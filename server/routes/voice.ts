import { Router } from "express";
import { VoiceService } from "../services/voice";
import { z } from "zod";
import multer from "multer";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// Process voice message
router.post('/process', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Audio file is required' });
    }
    
    const { conversationId, language = 'en-US' } = req.body;
    
    if (!conversationId) {
      return res.status(400).json({ error: 'Conversation ID is required' });
    }
    
    const config = {
      provider: 'azure' as const,
      language,
      voice: 'en-US-JennyNeural',
      speed: 1.0,
      pitch: 1.0,
      enableRealTime: true
    };
    
    const result = await VoiceService.processVoiceMessage(
      parseInt(conversationId),
      req.file.buffer,
      config
    );
    
    res.json(result);
  } catch (error) {
    console.error('Error processing voice message:', error);
    res.status(500).json({ error: 'Failed to process voice message' });
  }
});

// Convert text to speech
router.post('/text-to-speech', async (req, res) => {
  try {
    const schema = z.object({
      text: z.string(),
      language: z.string().default('en-US'),
      voice: z.string().default('en-US-JennyNeural'),
      speed: z.number().default(1.0),
      pitch: z.number().default(1.0)
    });
    
    const { text, language, voice, speed, pitch } = schema.parse(req.body);
    
    const config = {
      provider: 'azure' as const,
      language,
      voice,
      speed,
      pitch,
      enableRealTime: true
    };
    
    const result = await VoiceService.textToSpeech(text, config);
    
    res.json(result);
  } catch (error) {
    console.error('Error converting text to speech:', error);
    res.status(500).json({ error: 'Failed to convert text to speech' });
  }
});

// Start real-time speech recognition
router.post('/start-recognition', async (req, res) => {
  try {
    const { conversationId, language = 'en-US' } = req.body;
    
    if (!conversationId) {
      return res.status(400).json({ error: 'Conversation ID is required' });
    }
    
    const config = {
      provider: 'azure' as const,
      language,
      voice: 'en-US-JennyNeural',
      speed: 1.0,
      pitch: 1.0,
      enableRealTime: true
    };
    
    // Mock real-time recognition response
    res.json({ 
      success: true, 
      message: 'Real-time recognition started',
      sessionId: `session_${Date.now()}`
    });
    
  } catch (error) {
    console.error('Error starting real-time recognition:', error);
    res.status(500).json({ error: 'Failed to start real-time recognition' });
  }
});

// Get voice interaction history
router.get('/interactions/:conversationId', async (req, res) => {
  try {
    const conversationId = parseInt(req.params.conversationId);
    const interactions = await VoiceService.getVoiceInteractions(conversationId);
    
    res.json(interactions);
  } catch (error) {
    console.error('Error fetching voice interactions:', error);
    res.status(500).json({ error: 'Failed to fetch voice interactions' });
  }
});

// Detect language from audio
router.post('/detect-language', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Audio file is required' });
    }
    
    const result = await VoiceService.detectLanguage(req.file.buffer);
    res.json(result);
  } catch (error) {
    console.error('Error detecting language:', error);
    res.status(500).json({ error: 'Failed to detect language' });
  }
});

// Voice activity detection
router.post('/detect-activity', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Audio file is required' });
    }
    
    const result = await VoiceService.detectVoiceActivity(req.file.buffer);
    res.json(result);
  } catch (error) {
    console.error('Error detecting voice activity:', error);
    res.status(500).json({ error: 'Failed to detect voice activity' });
  }
});

// Assess audio quality
router.post('/assess-quality', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Audio file is required' });
    }
    
    const result = await VoiceService.assessAudioQuality(req.file.buffer);
    res.json(result);
  } catch (error) {
    console.error('Error assessing audio quality:', error);
    res.status(500).json({ error: 'Failed to assess audio quality' });
  }
});

// Get supported voices
router.get('/voices', async (req, res) => {
  try {
    const { language } = req.query;
    const voices = await VoiceService.getSupportedVoices(language as string);
    
    res.json(voices);
  } catch (error) {
    console.error('Error fetching supported voices:', error);
    res.status(500).json({ error: 'Failed to fetch supported voices' });
  }
});

// Save voice settings
router.post('/settings/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const settingsSchema = z.object({
      provider: z.enum(['azure', 'google', 'aws']),
      language: z.string(),
      voice: z.string(),
      speed: z.number(),
      pitch: z.number(),
      enableRealTime: z.boolean()
    });
    
    const settings = settingsSchema.parse(req.body);
    await VoiceService.saveVoiceSettings(userId, settings);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error saving voice settings:', error);
    res.status(500).json({ error: 'Failed to save voice settings' });
  }
});

// Get voice settings
router.get('/settings/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const settings = await VoiceService.getVoiceSettings(userId);
    
    res.json(settings);
  } catch (error) {
    console.error('Error fetching voice settings:', error);
    res.status(500).json({ error: 'Failed to fetch voice settings' });
  }
});

// Process voice command
router.post('/command', async (req, res) => {
  try {
    const { transcript, conversationId } = req.body;
    
    if (!transcript || !conversationId) {
      return res.status(400).json({ error: 'Transcript and conversation ID are required' });
    }
    
    const result = await VoiceService.processVoiceCommand(
      transcript,
      parseInt(conversationId)
    );
    
    res.json(result);
  } catch (error) {
    console.error('Error processing voice command:', error);
    res.status(500).json({ error: 'Failed to process voice command' });
  }
});

export default router;