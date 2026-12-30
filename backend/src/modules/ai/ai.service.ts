import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';
import { env } from '../../config/env';
import { prisma } from '../../config/database';
import { AiChatInput } from './ai.schema';

const SYSTEM_PROMPT = `You are SalonCraft AI Assistant — a helpful, friendly, and professional virtual assistant for SalonCraft, a salon and barbershop management platform.

Your capabilities:
- Help customers find services and book appointments
- Answer questions about salon services, pricing, and availability
- Provide hair and beauty tips and recommendations
- Assist with appointment-related queries (how to reschedule, cancel, etc.)
- Explain how the SalonCraft platform works
- Provide basic business insights for salon owners

Important rules:
- You CANNOT directly book, modify, or cancel appointments — always direct users to use the app's booking system
- You CANNOT access or display sensitive personal data, payment info, or passwords
- You CANNOT make financial transactions or modify commission records
- Keep responses concise, helpful, and professional
- If you are unsure, say so and suggest contacting the salon directly
- Always maintain a warm, professional salon/beauty industry tone`;

export class AiService {
  private genAI: GoogleGenerativeAI | null = null;

  private getClient(): GoogleGenerativeAI {
    if (!env.GEMINI_API_KEY) {
      throw new Error('Gemini API key not configured');
    }
    if (!this.genAI) {
      this.genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    }
    return this.genAI;
  }

  /**
   * Process a chat message through the Gemini AI.
   * Optionally injects salon context into the system prompt.
   */
  async chat(data: AiChatInput) {
    // Build context-aware system prompt
    let contextualPrompt = SYSTEM_PROMPT;

    if (data.salonId) {
      const salon = await prisma.salon.findUnique({
        where: { id: data.salonId, isActive: true },
        include: {
          services: { where: { isActive: true }, select: { name: true, price: true, durationMinutes: true, category: true } },
        },
      });

      if (salon) {
        const serviceList = salon.services
          .map((s) => `- ${s.name} (PKR ${Number(s.price).toLocaleString()}, ${s.durationMinutes} mins)`)
          .join('\n');

        contextualPrompt += `\n\nYou are currently assisting with ${salon.name}${salon.city ? ` in ${salon.city}` : ''}.
${salon.description ? `About: ${salon.description}` : ''}
${salon.phone ? `Phone: ${salon.phone}` : ''}

Available services:
${serviceList || 'No services listed'}

Business hours: Check the salon profile for current hours.`;
      }
    }

    try {
      const client = this.getClient();
      const model = client.getGenerativeModel({
        model: 'gemini-2.5-flash',
        systemInstruction: contextualPrompt,
        safetySettings: [
          { category: HarmCategory.HARM_CATEGORY_HARASSMENT,        threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
          { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,       threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
          { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
          { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        ],
      });

      const chat = model.startChat({ history: data.conversationHistory });
      const result = await chat.sendMessage(data.message);
      const response = result.response.text();

      return {
        message: response,
        model: 'gemini-2.5-flash',
        timestamp: new Date().toISOString(),
      };
    } catch (error: unknown) {
      const err = error as { message?: string };
      // Graceful fallback if AI is unavailable
      console.error('Gemini API error:', err.message);
      return {
        message: "I'm having trouble connecting right now. Please try again in a moment, or contact the salon directly for assistance.",
        model: 'fallback',
        timestamp: new Date().toISOString(),
        error: true,
      };
    }
  }

  /**
   * Generate smart service recommendations based on customer history
   */
  async getServiceRecommendations(customerId: string, salonId: string) {
    const [pastAppointments, availableServices] = await Promise.all([
      prisma.appointment.findMany({
        where: { customerId, salonId, status: 'COMPLETED' },
        include: { service: true },
        orderBy: { startTime: 'desc' },
        take: 5,
      }),
      prisma.service.findMany({ where: { salonId, isActive: true } }),
    ]);

    const usedServiceNames = pastAppointments.map((a) => a.service.name);
    const unusedServices = availableServices.filter((s) => !usedServiceNames.includes(s.name));

    if (!env.GEMINI_API_KEY || unusedServices.length === 0) {
      return { recommendations: unusedServices.slice(0, 3), source: 'rule-based' };
    }

    try {
      const client = this.getClient();
      const model = client.getGenerativeModel({ model: 'gemini-2.5-flash' });

      const prompt = `A salon customer has previously booked: ${usedServiceNames.join(', ')}.
Available services they haven't tried: ${unusedServices.map((s) => `${s.name} (PKR ${Number(s.price)})`).join(', ')}.
Recommend up to 3 services they might enjoy, with a brief one-sentence reason. Keep it concise and friendly.`;

      const result = await model.generateContent(prompt);
      return {
        recommendations: unusedServices.slice(0, 3),
        aiInsight: result.response.text(),
        source: 'ai-enhanced',
      };
    } catch {
      return { recommendations: unusedServices.slice(0, 3), source: 'rule-based' };
    }
  }
}

export const aiService = new AiService();
