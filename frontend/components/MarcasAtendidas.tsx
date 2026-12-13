"use client";

const MARCAS = [
  "BAJAJ",
  "HONDA",
  "YAMAHA",
  "SUZUKI",
  "RONCO",
  "WANXIN",
  "BAJAJ TORITO",
  "ZONGSHEN",
  "LIFAN",
  "TVS",
  "ITALIKA",
  "NEXUS",
];

export default function MarcasAtendidas() {
  const listaDoble = [...MARCAS, ...MARCAS];

  return (
    <section className="max-w-7xl mx-auto px-6 pb-16">
      <div className="bg-[#121722]/80 border border-gray-800/80 rounded-3xl py-6 px-4 overflow-hidden relative">
        <p className="text-center text-[9px] font-black uppercase tracking-[0.4em] text-gray-500 mb-4">
          Especialistas en todas las marcas de motos y mototaxis
        </p>

        <div className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#121722] to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#121722] to-transparent z-10" />

          <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
            {listaDoble.map((marca, i) => (
              <div
                key={`${marca}-${i}`}
                className="flex items-center gap-6 px-6 shrink-0"
              >
                <span className="text-sm sm:text-base font-black italic tracking-widest text-gray-400 hover:text-orange-500 transition-colors select-none">
                  {marca}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-orange-600/50" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
