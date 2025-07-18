import { db } from "../db";
import { voiceInteractions, conversations } from "@shared/schema";
import { eq } from "drizzle-orm";

export interface VoiceConfig {
  provider: 'azure' | 'google' | 'aws';
  language: string;
  voice: string;
  speed: number;
  pitch: number;
  enableRealTime: boolean;
}

export interface VoiceInteraction {
  id: number;
  conversationId: number;
  audioUrl: string;
  transcript: string;
  confidence: number;
  language: string;
  duration: number;
  createdAt: Date;
}

export interface SpeechToTextResult {
  transcript: string;
  confidence: number;
  language: string;
  duration: number;
  words?: Array<{
    word: string;
    startTime: number;
    endTime: number;
    confidence: number;
  }>;
}

export interface TextToSpeechResult {
  audioUrl: string;
  audioData: Buffer;
  duration: number;
  format: 'mp3' | 'wav' | 'ogg';
}

export class VoiceService {
  // Speech-to-Text using Azure Speech Services
  static async speechToText(
    audioData: Buffer,
    config: VoiceConfig
  ): Promise<SpeechToTextResult> {
    if (!process.env.AZURE_SPEECH_KEY || !process.env.AZURE_SPEECH_REGION) {
      throw new Error('Azure Speech credentials not configured');
    }

    try {
      const response = await fetch(
        `https://${process.env.AZURE_SPEECH_REGION}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1`,
        {
          method: 'POST',
          headers: {
            'Ocp-Apim-Subscription-Key': process.env.AZURE_SPEECH_KEY,
            'Content-Type': 'audio/wav',
            'Accept': 'application/json'
          },
          body: audioData
        }
      );

      if (!response.ok) {
        throw new Error(`Speech recognition failed: ${response.statusText}`);
      }

      const result = await response.json();
      
      return {
        transcript: result.DisplayText || result.NBest?.[0]?.Display || '',
        confidence: result.NBest?.[0]?.Confidence || 0.8,
        language: config.language,
        duration: result.Duration || 0,
        words: result.NBest?.[0]?.Words?.map((word: any) => ({
          word: word.Word,
          startTime: word.Offset,
          endTime: word.Offset + word.Duration,
          confidence: word.Confidence
        }))
      };
    } catch (error) {
      console.error('Speech-to-text error:', error);
      throw error;
    }
  }

  // Text-to-Speech using Azure Speech Services
  static async textToSpeech(
    text: string,
    config: VoiceConfig
  ): Promise<TextToSpeechResult> {
    if (!process.env.AZURE_SPEECH_KEY || !process.env.AZURE_SPEECH_REGION) {
      throw new Error('Azure Speech credentials not configured');
    }

    const ssml = `
      <speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${config.language}">
        <voice name="${config.voice}">
          <prosody rate="${config.speed}" pitch="${config.pitch}">
            ${text}
          </prosody>
        </voice>
      </speak>
    `;

    try {
      const response = await fetch(
        `https://${process.env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`,
        {
          method: 'POST',
          headers: {
            'Ocp-Apim-Subscription-Key': process.env.AZURE_SPEECH_KEY,
            'Content-Type': 'application/ssml+xml',
            'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm'
          },
          body: ssml
        }
      );

      if (!response.ok) {
        throw new Error(`Text-to-speech failed: ${response.statusText}`);
      }

      const audioData = Buffer.from(await response.arrayBuffer());
      const audioUrl = await this.saveAudioFile(audioData, 'wav');

      return {
        audioUrl,
        audioData,
        duration: this.calculateAudioDuration(audioData),
        format: 'wav'
      };
    } catch (error) {
      console.error('Text-to-speech error:', error);
      throw error;
    }
  }

  // Real-time speech recognition
  static async startRealTimeRecognition(
    conversationId: number,
    config: VoiceConfig,
    onTranscript: (transcript: string, isFinal: boolean) => void
  ): Promise<void> {
    // This would implement WebSocket connection for real-time speech recognition
    console.log('Starting real-time speech recognition for conversation:', conversationId);
    
    // Simulate real-time transcription (in production, this would use WebSocket)
    const mockTranscripts = [
      'Hello, I need help with',
      'Hello, I need help with my pension',
      'Hello, I need help with my pension contributions'
    ];

    for (let i = 0; i < mockTranscripts.length; i++) {
      setTimeout(() => {
        onTranscript(mockTranscripts[i], i === mockTranscripts.length - 1);
      }, (i + 1) * 1000);
    }
  }

  // Process voice message
  static async processVoiceMessage(
    conversationId: number,
    audioData: Buffer,
    config: VoiceConfig
  ): Promise<{
    transcript: string;
    audioUrl: string;
    voiceInteractionId: number;
  }> {
    // Convert speech to text
    const speechResult = await this.speechToText(audioData, config);
    
    // Save audio file
    const audioUrl = await this.saveAudioFile(audioData, 'wav');
    
    // Store voice interaction
    const [voiceInteraction] = await db
      .insert(voiceInteractions)
      .values({
        conversationId,
        audioUrl,
        transcript: speechResult.transcript,
        confidence: speechResult.confidence,
        language: speechResult.language,
        duration: speechResult.duration
      })
      .returning();

    return {
      transcript: speechResult.transcript,
      audioUrl,
      voiceInteractionId: voiceInteraction.id
    };
  }

  // Generate voice response
  static async generateVoiceResponse(
    text: string,
    config: VoiceConfig
  ): Promise<TextToSpeechResult> {
    return await this.textToSpeech(text, config);
  }

  // Get voice interaction history
  static async getVoiceInteractions(conversationId: number): Promise<VoiceInteraction[]> {
    const interactions = await db
      .select()
      .from(voiceInteractions)
      .where(eq(voiceInteractions.conversationId, conversationId))
      .orderBy(voiceInteractions.createdAt);

    return interactions.map(interaction => ({
      id: interaction.id,
      conversationId: interaction.conversationId,
      audioUrl: interaction.audioUrl,
      transcript: interaction.transcript,
      confidence: interaction.confidence,
      language: interaction.language,
      duration: interaction.duration,
      createdAt: interaction.createdAt
    }));
  }

  // Language detection
  static async detectLanguage(audioData: Buffer): Promise<{
    language: string;
    confidence: number;
  }> {
    // Mock language detection (in production, would use Azure Speech Services)
    return {
      language: 'en-US',
      confidence: 0.95
    };
  }

  // Voice activity detection
  static async detectVoiceActivity(audioData: Buffer): Promise<{
    hasVoice: boolean;
    silencePercentage: number;
    loudnessLevel: number;
  }> {
    // Mock voice activity detection (in production, would analyze audio)
    return {
      hasVoice: true,
      silencePercentage: 0.1,
      loudnessLevel: 0.7
    };
  }

  // Audio quality assessment
  static async assessAudioQuality(audioData: Buffer): Promise<{
    quality: 'poor' | 'fair' | 'good' | 'excellent';
    noiseLevel: number;
    clarity: number;
    recommendations: string[];
  }> {
    // Mock audio quality assessment
    return {
      quality: 'good',
      noiseLevel: 0.2,
      clarity: 0.8,
      recommendations: [
        'Consider using a noise-canceling microphone',
        'Ensure stable internet connection for better quality'
      ]
    };
  }

  // Save audio file (simplified - in production would use cloud storage)
  static async saveAudioFile(audioData: Buffer, format: string): Promise<string> {
    const filename = `voice_${Date.now()}.${format}`;
    const audioUrl = `/audio/${filename}`;
    
    // In production, this would save to cloud storage like AWS S3 or Azure Blob
    console.log(`Saving audio file: ${filename} (${audioData.length} bytes)`);
    
    return audioUrl;
  }

  // Calculate audio duration from buffer
  static calculateAudioDuration(audioData: Buffer): number {
    // Simplified duration calculation (in production, would analyze audio headers)
    return Math.ceil(audioData.length / 44100 / 2); // Assuming 44.1kHz 16-bit audio
  }

  // Get supported voices
  static async getSupportedVoices(language?: string): Promise<Array<{
    name: string;
    displayName: string;
    gender: 'male' | 'female' | 'neutral';
    language: string;
    locale: string;
  }>> {
    // Mock voice list (in production, would fetch from Azure Speech Services)
    const voices = [
      {
        name: 'en-US-JennyNeural',
        displayName: 'Jenny (US English)',
        gender: 'female' as const,
        language: 'English',
        locale: 'en-US'
      },
      {
        name: 'en-US-GuyNeural',
        displayName: 'Guy (US English)',
        gender: 'male' as const,
        language: 'English',
        locale: 'en-US'
      },
      {
        name: 'en-GB-LibbyNeural',
        displayName: 'Libby (UK English)',
        gender: 'female' as const,
        language: 'English',
        locale: 'en-GB'
      }
    ];

    return language 
      ? voices.filter(voice => voice.locale.startsWith(language))
      : voices;
  }

  // Voice settings management
  static async saveVoiceSettings(userId: string, settings: VoiceConfig): Promise<void> {
    // Save user's voice preferences
    console.log('Saving voice settings for user:', userId, settings);
    // In production, would save to user preferences table
  }

  // Get voice settings
  static async getVoiceSettings(userId: string): Promise<VoiceConfig> {
    // Get user's voice preferences
    return {
      provider: 'azure',
      language: 'en-US',
      voice: 'en-US-JennyNeural',
      speed: 1.0,
      pitch: 1.0,
      enableRealTime: true
    };
  }

  // Voice command processing
  static async processVoiceCommand(
    transcript: string,
    conversationId: number
  ): Promise<{
    intent: string;
    confidence: number;
    parameters: Record<string, any>;
    response: string;
  }> {
    // Simple command processing (in production, would use NLP)
    const lowerTranscript = transcript.toLowerCase();
    
    if (lowerTranscript.includes('help') || lowerTranscript.includes('assist')) {
      return {
        intent: 'help_request',
        confidence: 0.9,
        parameters: {},
        response: 'I\'m here to help! What can I assist you with regarding your HR policies and procedures?'
      };
    }

    if (lowerTranscript.includes('leave') || lowerTranscript.includes('vacation')) {
      return {
        intent: 'leave_inquiry',
        confidence: 0.85,
        parameters: { topic: 'leave' },
        response: 'I can help you with leave policies and procedures. What specific information do you need about leave requests?'
      };
    }

    return {
      intent: 'general_query',
      confidence: 0.7,
      parameters: { query: transcript },
      response: 'I understand you have a question. Let me help you find the information you need.'
    };
  }
}