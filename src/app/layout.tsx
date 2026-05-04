import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Manrope, STIX_Two_Text, Sora } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-manrope",
});

const sora = Sora({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-sora",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-jetbrains-mono",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-inter",
});

const stixTwoText = STIX_Two_Text({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-stix-two-text",
});

export const metadata: Metadata = {
  title: "Codex Learning Platform",
  description: "Platforma enterprise pentru invatare algoritmica, monitorizare si evaluare continua.",
};

type RootLayoutProps = {
  children: React.ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="ro">
      <body className={`${manrope.variable} ${sora.variable} ${jetbrainsMono.variable} ${inter.variable} ${stixTwoText.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
