import type { VercelRequest, VercelResponse } from '@vercel/node';

// ============================================================
//  STARÝ AI CHATBOT – VYPNUTO
//  Widget na webu se nepoužívá. Tenhle soubor jen odpoví „už neexistuje“,
//  aby nikdo nemohl přes web čerpat kredit API.
//  Soubor (celou složku api/api) můžeš na GitHubu klidně smazat
//  a ve Vercelu odebrat proměnnou ANTHROPIC_API_KEY, pokud ji nic jiného nepoužívá.
// ============================================================
export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(410).json({ success: false, message: 'Chat už není k dispozici.' });
}
