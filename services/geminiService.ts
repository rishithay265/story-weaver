import { GoogleGenAI, Type, Modality } from "@google/genai";
import type { StoryContent } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

/**
 * A helper function to make JSON generation calls to Gemini.
 */
async function generateJson(model: string, prompt: string, schema: any) {
    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: schema,
        }
    });
    return JSON.parse(response.text);
}


export async function generateStoryWithImages(
    idea: string,
    genre: string,
    sceneCount: number,
    characterImageDetails: { data: string; mimeType: string } | null
): Promise<StoryContent> {
    try {
        let base64ImageBytes: string;
        let imageMimeType: string;
        let characterDescription: string;

        // --- Step 1: Establish the character's visual identity and description ---
        if (characterImageDetails) {
            // User provided an image, so we use it and generate a description from it.
            base64ImageBytes = characterImageDetails.data;
            imageMimeType = characterImageDetails.mimeType;
            
            const descriptionPrompt = "Analyze the provided image and describe the main character in detail. Focus on their key visual features like clothing, hair style and color, facial features, species (if not human), and any notable accessories. This description will be used to maintain their appearance perfectly in other scenes.";
            const descriptionResponse = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: {
                    parts: [
                        { inlineData: { data: base64ImageBytes, mimeType: imageMimeType } },
                        { text: descriptionPrompt }
                    ]
                }
            });
            characterDescription = descriptionResponse.text;
            if (!characterDescription) {
                 throw new Error("AI failed to generate a description from the provided image.");
            }

        } else {
            // No image provided. Generate a character description first, then an image.
            const charDescriptionPrompt = `Based on the story idea "${idea}" and genre "${genre}", create a detailed visual description of a single main character. The description should be vivid and specific enough to be illustrated. Respond in JSON.`;
            
            const charDescriptionSchema = {
                type: Type.OBJECT,
                properties: {
                    characterDescription: { type: Type.STRING }
                },
                required: ["characterDescription"]
            };
            
            const charData = await generateJson("gemini-2.5-flash", charDescriptionPrompt, charDescriptionSchema);
            characterDescription = charData.characterDescription;
            
            if (!characterDescription) {
                throw new Error("AI failed to generate a character description.");
            }
            
            // Generate base character image from the new description
            const imageGenPrompt = `A ${genre}-style illustration of: ${characterDescription}. Neo-Brutalism art style with thick black outlines, bold solid colors, and harsh shadows. The character should be clearly visible against a simple, plain background. Full body shot.`;
            
            const baseImageResponse = await ai.models.generateImages({
                model: 'imagen-4.0-generate-001',
                prompt: imageGenPrompt,
                config: {
                    numberOfImages: 1,
                    outputMimeType: 'image/jpeg',
                    aspectRatio: '1:1',
                },
            });
            
            if (!baseImageResponse.generatedImages || baseImageResponse.generatedImages.length === 0) {
                throw new Error("Failed to generate base character image.");
            }
            base64ImageBytes = baseImageResponse.generatedImages[0].image.imageBytes;
            imageMimeType = 'image/jpeg'; // The generated image is a jpeg
        }

        // --- Step 2: Generate the story text using the character description ---
        const storyGenPrompt = `You are a creative storyteller. Write a short story for the genre '${genre}' based on this idea: '${idea}'.
        The main character is: ${characterDescription}.
        The story should be broken into exactly ${sceneCount} distinct scenes. Also, create a catchy title for the story.
        Respond in JSON format.`;
        
        const storySchema = {
            type: Type.OBJECT,
            properties: {
                title: { type: Type.STRING },
                story: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["title", "story"]
        };

        const storyData = await generateJson("gemini-2.5-flash", storyGenPrompt, storySchema);
        const { title, story: storyPartsText } = storyData;

        if (!title || !storyPartsText || storyPartsText.length === 0) {
            throw new Error("AI failed to generate a valid story structure.");
        }

        // --- Step 3: Generate an image for each scene, ensuring character consistency ---
        const storyParts: { text: string; image: string }[] = [];
        const baseCharacterImageForRegen = { data: base64ImageBytes, mimeType: imageMimeType };

        for (const sceneText of storyPartsText) {
            const imageUrl = await regenerateSceneImage(baseCharacterImageForRegen, characterDescription, sceneText, "");
            storyParts.push({ text: sceneText, image: imageUrl });
        }

        return { 
            title, 
            storyParts, 
            baseCharacterImage: baseCharacterImageForRegen,
            characterDescription 
        };

    } catch (error) {
        console.error("Error generating story:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to generate story with images: ${error.message}`);
        }
        throw new Error("An unknown error occurred during story generation.");
    }
}


export async function regenerateSceneImage(
    baseCharacterImage: { data: string; mimeType: string },
    characterDescription: string,
    sceneText: string,
    regenerationPrompt: string
): Promise<string> {
    try {
        const userGuidance = regenerationPrompt.trim() 
            ? `\n**USER'S GUIDANCE FOR REGENERATION:** "${regenerationPrompt}"`
            : '';

        const editImagePrompt = `You are an expert image editor. Your task is to place a specific character into a new scene.
        **Source Character Image:** The provided image contains the character.
        **Character Description:** "${characterDescription}".
        **New Scene:** "${sceneText}".${userGuidance}
        
        **CRITICAL INSTRUCTIONS:**
        1.  **Replicate the character PERFECTLY.** Do not change their face, body, clothing, or any features from the source image. Maintain 100% visual consistency.
        2.  Draw the new scene elements around the character in a bold Neo-Brutalism art style, matching the source.
        3.  If the user provides guidance, incorporate their suggestions into the scene's composition or mood while still following all other instructions.
        4.  Do not add any text to the image.
        5.  The final image must contain the character.
        `;

        const sceneImageResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image-preview',
            contents: {
                parts: [
                    { inlineData: { data: baseCharacterImage.data, mimeType: baseCharacterImage.mimeType } },
                    { text: editImagePrompt },
                ],
            },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });

        const imagePart = sceneImageResponse.candidates?.[0]?.content?.parts.find(p => p.inlineData);

        if (imagePart && imagePart.inlineData) {
            return `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
        } else {
            // If the model fails to return an image, we can throw an error to be caught by the UI.
            throw new Error("AI failed to return a valid image for the scene.");
        }
    } catch (error) {
        console.error("Error regenerating scene image:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to regenerate scene image: ${error.message}`);
        }
        throw new Error("An unknown error occurred during image regeneration.");
    }
}