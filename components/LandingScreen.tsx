"use client";

import Image from "next/image";
import { ArrowRight, Camera, Layers, Lock, Sparkles } from "lucide-react";

interface LandingScreenProps {
  onStart: () => void;
}

const MARQUEE_ITEMS = [
  "FOTOMU TIDAK PERNAH DIKIRIM KE SERVER",
  "100% BERJALAN DI BROWSER",
  "TANPA LOGIN · TANPA DATABASE",
  "EDITOR FRAME ALA KOLASE",
  "DATA HILANG SAAT TAB DITUTUP",
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Pilih Layout & Ambil Foto",
    description:
      "Pilih strip 2–4 foto, grid 2×2, atau polaroid. Jepret otomatis dengan hitung mundur atau unggah dari galeri.",
    accent: "bg-[#6C4DFF] text-[#F6F0E4]",
  },
  {
    step: "02",
    title: "Racik Frame Ala Kolase",
    description:
      "Pilih template zine atau susun sendiri stiker, teks, bentuk, dan overlay PNG dengan kontrol layer & snap.",
    accent: "bg-[#FF7A2F] text-[#14111F]",
  },
  {
    step: "03",
    title: "Unduh Resolusi Tinggi",
    description:
      "Gabungkan jadi PNG/JPG tajam langsung di perangkatmu, atau simpan desain frame kosong sebagai file JSON.",
    accent: "bg-[#2BD9C8] text-[#14111F]",
  },
];

export function LandingScreen({ onStart }: LandingScreenProps) {
  return (
    <div className="relative overflow-hidden">
      {/* Animated holographic mesh backdrop (transform-only 60fps, disabled on reduced-motion / low-perf) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="animate-mesh-drift absolute -inset-[20%] opacity-[var(--mesh-opacity)]"
          style={{
            background:
              "radial-gradient(circle at 18% 25%, #6C4DFF 0%, transparent 42%), radial-gradient(circle at 82% 20%, #2BD9C8 0%, transparent 40%), radial-gradient(circle at 60% 78%, #C6F432 0%, transparent 44%), radial-gradient(circle at 22% 80%, #FF7A2F 0%, transparent 36%)",
          }}
        />
        <div className="kolase-grain absolute inset-0" />
      </div>

      {/* Zine Marquee Strip */}
      <div className="relative z-10 overflow-hidden border-b-[2.5px] border-[var(--border-ink)] bg-[#14111F] py-2.5 text-[#F6F0E4]">
        <div className="animate-marquee">
          {[0, 1].map((dupIdx) => (
            <div
              key={dupIdx}
              aria-hidden={dupIdx === 1}
              className="flex shrink-0 items-center gap-6 pr-6 font-mono text-xs font-bold uppercase tracking-widest"
            >
              {MARQUEE_ITEMS.map((item, idx) => (
                <span key={idx} className="inline-flex items-center gap-6">
                  <span>{item}</span>
                  <span
                    className="inline-block h-2 w-2 rotate-45 bg-[#C6F432]"
                    aria-hidden="true"
                  />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Hero Section */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:pt-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left Column: Editorial Zine Typography + CTA */}
          <div className="relative lg:col-span-7">
            {/* Floating hand-drawn SVG stickers */}
            <Image
              src="/stickers/sparkle.svg"
              alt=""
              width={48}
              height={48}
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 right-2 hidden h-12 w-12 rotate-12 sm:block lg:right-12"
            />

            <div className="mb-5 inline-flex flex-wrap items-center gap-2">
              <span className="rounded-full border-2 border-[var(--border-ink)] bg-[#C6F432] px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-wider text-[#14111F]">
                EDISI STUDIO KOLASE
              </span>
              <span className="rounded-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-wider">
                CLIENT-SIDE ONLY
              </span>
            </div>

            <h1 className="font-display text-5xl font-extrabold leading-[0.94] tracking-tight sm:text-7xl xl:text-[5.25rem]">
              <span className="block">CETAK</span>
              <span className="block">
                <span className="font-serif text-[1.08em] font-normal italic text-[#6C4DFF] dark:text-[#C6F432]">
                  Momen
                </span>{" "}
                JADI
              </span>
              <span className="inline-block torn-paper-edge bg-[#14111F] px-3.5 py-1.5 text-[#C6F432] dark:bg-[#F6F0E4] dark:text-[#14111F]">
                KOLASE.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
              Photobooth interaktif dengan editor frame bergaya galeri seni
              kontemporer &amp; zine. Jepret beruntun, tempel stiker, atur
              komposisi bebas, lalu unduh hasilnya dalam hitungan detik.
            </p>

            {/* Primary CTA & Privacy Statement */}
            <div className="mt-8 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onStart}
                className="kolase-btn-lime inline-flex min-h-[56px] cursor-pointer items-center justify-center gap-3 rounded-2xl px-8 py-4 font-display text-xl font-extrabold tracking-tight"
              >
                <Camera className="h-6 w-6 shrink-0" aria-hidden="true" />
                <span>Mulai</span>
                <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
              </button>

              <div className="kolase-card flex items-center gap-3 rounded-2xl px-4 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--border-ink)] bg-[#2BD9C8] text-[#14111F]">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="text-xs leading-snug sm:text-sm">
                  <p className="font-bold">
                    Fotomu tidak pernah dikirim ke server
                  </p>
                  <p className="text-[var(--text-muted)]">
                    Semua data hilang saat tab ditutup, kecuali kamu unduh atau
                    ekspor JSON.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Tilted Collage Photo-Strip Stack (straightens on hover/touch) */}
          <div className="relative flex min-h-[360px] items-center justify-center py-4 lg:col-span-5 lg:min-h-[440px]">
            {/* Tape & Sticker Doodles */}
            <Image
              src="/stickers/tape.svg"
              alt=""
              width={144}
              height={40}
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 left-1/2 z-30 h-10 w-36 -translate-x-1/2 -rotate-3"
            />
            <Image
              src="/stickers/bolt.svg"
              alt=""
              width={56}
              height={56}
              aria-hidden="true"
              className="pointer-events-none absolute bottom-4 left-2 z-30 h-14 w-14 -rotate-12 sm:left-6"
            />
            <Image
              src="/stickers/camera-zine.svg"
              alt=""
              width={80}
              height={64}
              aria-hidden="true"
              className="pointer-events-none absolute right-1 top-6 z-30 h-16 w-20 rotate-12 sm:right-4"
            />
            <Image
              src="/stickers/spiral.svg"
              alt=""
              width={80}
              height={80}
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 right-4 z-0 h-20 w-20 opacity-80"
            />

            {/* Back Strip Card */}
            <div
              tabIndex={0}
              aria-label="Contoh pratinjau strip kolase 2"
              className="kolase-card group absolute z-10 w-52 -translate-x-12 translate-y-4 -rotate-8 cursor-pointer rounded-2xl p-3 transition-transform duration-300 ease-out hover:z-30 hover:translate-x-0 hover:translate-y-0 hover:rotate-0 focus-visible:z-30 focus-visible:rotate-0 sm:w-56 sm:-translate-x-16"
            >
              <div className="holo-gradient rounded-xl border-2 border-[var(--border-ink)] p-2.5">
                <div className="space-y-2">
                  <div className="h-20 rounded-lg border-2 border-[#14111F] bg-[#F6F0E4] p-2">
                    <div className="h-full w-full rounded bg-[#6C4DFF]/20" />
                  </div>
                  <div className="h-20 rounded-lg border-2 border-[#14111F] bg-[#F6F0E4] p-2">
                    <div className="h-full w-full rounded bg-[#FF7A2F]/25" />
                  </div>
                  <div className="h-20 rounded-lg border-2 border-[#14111F] bg-[#F6F0E4] p-2">
                    <div className="h-full w-full rounded bg-[#2BD9C8]/25" />
                  </div>
                </div>
                <p className="mt-2.5 text-center font-mono text-[10px] font-bold uppercase tracking-widest text-[#14111F]">
                  HOLO STRIP · 03
                </p>
              </div>
            </div>

            {/* Front Strip Card */}
            <div
              tabIndex={0}
              aria-label="Contoh pratinjau strip kolase utama"
              className="kolase-card-lg group relative z-20 w-56 translate-x-6 rotate-6 cursor-pointer rounded-2xl p-3.5 transition-transform duration-300 ease-out hover:rotate-0 focus-visible:rotate-0 active:rotate-0 sm:w-64 sm:translate-x-10"
            >
              <div className="rounded-xl border-2 border-[var(--border-ink)] bg-[#14111F] p-3 text-[#F6F0E4]">
                <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-[#C6F432]">
                  <span>VOL. 01</span>
                  <span>2026</span>
                </div>

                <div className="space-y-2.5">
                  <div className="relative h-24 overflow-hidden rounded-lg border-2 border-[#F6F0E4] bg-[#6C4DFF]">
                    <div className="absolute -bottom-3 -right-3 h-14 w-14 rounded-full border-2 border-[#14111F] bg-[#C6F432]" />
                    <div className="p-2.5 font-serif text-lg italic text-[#F6F0E4]">
                      Pose 01
                    </div>
                  </div>

                  <div className="relative h-24 overflow-hidden rounded-lg border-2 border-[#F6F0E4] bg-[#FF7A2F]">
                    <div className="absolute right-3 top-2 h-8 w-8 rotate-12 border-2 border-[#14111F] bg-[#2BD9C8]" />
                    <div className="p-2.5 font-display text-sm font-extrabold uppercase text-[#14111F]">
                      Pose 02
                    </div>
                  </div>

                  <div className="relative h-24 overflow-hidden rounded-lg border-2 border-[#F6F0E4] bg-[#2BD9C8]">
                    <div className="absolute bottom-2 left-3 h-6 w-16 rounded-full border-2 border-[#14111F] bg-[#F6F0E4]" />
                    <div className="p-2.5 font-mono text-xs font-bold uppercase text-[#14111F]">
                      Pose 03
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#F6F0E4]/25 pt-2">
                  <span className="font-display text-sm font-bold tracking-tight">
                    STUDIO KOLASE
                  </span>
                  <span className="rounded bg-[#C6F432] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#14111F]">
                    ZINE
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* How It Works Section */}
        <section
          aria-labelledby="cara-kerja-heading"
          className="mt-14 border-t-[2.5px] border-[var(--border-ink)] pt-10"
        >
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#6C4DFF] dark:text-[#2BD9C8]">
                ALUR SINGKAT
              </span>
              <h2
                id="cara-kerja-heading"
                className="mt-1 font-display text-2xl font-extrabold sm:text-3xl"
              >
                Tiga langkah menuju{" "}
                <span className="font-serif italic font-normal">cetakan</span>{" "}
                kolasemu
              </h2>
            </div>

            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase text-[var(--text-muted)]">
              <Sparkles className="h-4 w-4 text-[#FF7A2F]" aria-hidden="true" />
              <span>Siap dalam &lt; 2 menit</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {HOW_IT_WORKS.map((item, idx) => (
              <article
                key={item.step}
                className={`kolase-card relative rounded-2xl p-5 transition-transform duration-200 hover:-translate-y-1 ${
                  idx === 1 ? "md:translate-y-2" : ""
                }`}
              >
                <div className="mb-4 flex items-center justify-between">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[var(--border-ink)] font-mono text-sm font-bold ${item.accent}`}
                  >
                    {item.step}
                  </span>
                  <Layers
                    className="h-4 w-4 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="font-display text-xl font-extrabold">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
