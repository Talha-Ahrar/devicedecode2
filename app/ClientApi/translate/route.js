
import { NextResponse } from 'next/server';


export async function POST(request) {
    try {
      const { text, targetLanguage } = await request.json();
      
      if (!text || !targetLanguage) {
        return NextResponse.json({ 
          success: false, 
          message: 'Text and target language are required' 
        }, { 
          status: 400 
        });
      }
  
      // Using Google Cloud Translate API
      const response = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${process.env.GOOGLE_TRANSLATE_API_KEY}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          q: text,
          target: targetLanguage,
        }),
      });
  
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error?.message || 'Translation failed');
      }
  
      return NextResponse.json({ 
        success: true, 
        translatedText: data.data.translations[0].translatedText 
      });
  
    } catch (error) {
      console.error('Translation error:', error);
      return NextResponse.json({ 
        success: false, 
        message: 'Failed to translate text' 
      }, { 
        status: 500 
      });
    }
  }