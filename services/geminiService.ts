
import { GoogleGenAI, Type } from "@google/genai";
import { ScheduleEntry } from "../types";

export const extractScheduleFromImage = async (base64Image: string, todayIso: string): Promise<ScheduleEntry[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const systemInstruction = `
    You are an expert at extracting structured sports schedule data from club announcement posters.
    Specifically, you are looking for Aloña Mendi (from Oñati, Basque Country) club matches.
    
    IMPORTANT DATE CONTEXT:
    - Today's date is: ${todayIso}.
    - The provided image contains a schedule for the UPCOMING week (the 7-10 days following today).
    - If the image only mentions a day of the week (e.g., "Larunbata" or "Igandea") without a full date, you MUST calculate the specific date (YYYY-MM-DD) based on today's date.
    - Find the next occurrence of that weekday after or on today.
    
    LANGUAGE CONTEXT (Basque):
    - Astelehena: Monday, Asteartea: Tuesday, Asteazkena: Wednesday, Osteguna: Thursday, Ostirala: Friday, Larunbata: Saturday, Igandea: Sunday.
    - "Mendiko": Aloña Mendi's home field (often listed just as 'Mendiko').
    - "Kanpoan": Away.
    - "Etxean": Home.
    
    TEAM EXTRACTION:
    - You MUST separate the match into two distinct fields: 'home_team_name' and 'away_team_name'.
    - 'home_team_name' is the first team listed in the pairing.
    - 'away_team_name' is the second team listed in the pairing.
    
    Extract the following details for each match:
    - Sport (e.g., Football, Basketball, Handball, Karate, etc.)
    - Category (e.g., Senior, Juvenil, Kadete, Infantil, Alebin)
    - Division (e.g., Ohorezko Maila, 1. Erregionala, Erregional Preferentea)
    - Day of the week (In Basque: Astelehena, Asteartea, etc.)
    - Date (Strictly YYYY-MM-DD format)
    - Time (24h format, HH:MM)
    - home_team_name (Full name of the home team)
    - away_team_name (Full name of the away team)
    - opponent (The name of the team that is NOT Aloña Mendi)
    - location (Field or sports center, e.g., Zubikoa, Mendiko, Azkoitia, etc.)
    - homeAway (Either 'Home' or 'Away' from Aloña Mendi's perspective)

    Ensure precision and accuracy. Keep team names and locations exactly as they appear in the image.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/png',
            data: base64Image,
          },
        },
        {
          text: `Please extract the Aloña Mendi sports schedule from this image into a structured JSON array. Today is ${todayIso}. Identify Basque days of the week and locations correctly.`,
        },
      ],
    },
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            sport: { type: Type.STRING },
            category: { type: Type.STRING },
            division: { type: Type.STRING },
            day: { type: Type.STRING },
            date: { type: Type.STRING, description: "The date in YYYY-MM-DD format" },
            time: { type: Type.STRING },
            home_team_name: { type: Type.STRING },
            away_team_name: { type: Type.STRING },
            opponent: { type: Type.STRING },
            location: { type: Type.STRING },
            homeAway: { type: Type.STRING, enum: ['Home', 'Away'] },
          },
          required: ['sport', 'category', 'home_team_name', 'away_team_name', 'date', 'time', 'location'],
        },
      },
    },
  });

  try {
    const jsonStr = response.text.trim();
    return JSON.parse(jsonStr) as ScheduleEntry[];
  } catch (error) {
    console.error("Failed to parse Gemini response:", error);
    throw new Error("Datuen egitura ezin izan da zuzen interpretatu.");
  }
};
