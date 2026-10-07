"use client";
import { formatWhatsappText } from "@/lib/whatsapp-template";

// Renders WhatsApp's *bold*, _italic_, ~strike~ and ```mono``` markers.
export default function FormattedText({ text }) {
  return formatWhatsappText(text).map((part, i) => {
    if (part.startsWith("```") && part.endsWith("```") && part.length > 6)
      return (
        <code key={i} className="font-mono text-[0.92em]">
          {part.slice(3, -3)}
        </code>
      );
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) return <strong key={i}>{part.slice(1, -1)}</strong>;
    if (part.length > 2 && part.startsWith("_") && part.endsWith("_")) return <em key={i}>{part.slice(1, -1)}</em>;
    if (part.length > 2 && part.startsWith("~") && part.endsWith("~")) return <s key={i}>{part.slice(1, -1)}</s>;
    return part;
  });
}
