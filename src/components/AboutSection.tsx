import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import aboutBg from "@/assets/about-bg.jpg";

const AboutSection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="histoire" className="relative py-32 overflow-hidden">
      {/* Subtle bg */}
      <div className="absolute inset-0 opacity-20">
        <img src={aboutBg} alt="" className="w-full h-full object-cover" loading="lazy" width={1920} height={800} />
        <div className="absolute inset-0 bg-background/90" />
      </div>

      <div ref={ref} className="relative z-10 max-w-6xl mx-auto px-6 lg:px-12">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-center">
          {/* Left */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.9, ease: "easeOut" }}
          >
            <p className="font-body text-xs tracking-[0.4em] uppercase text-primary mb-4">Notre Histoire</p>
            <h2 className="font-display text-4xl sm:text-5xl text-foreground leading-tight mb-8">
              Là où la mer <br />
              <span className="italic text-primary">rencontre le palais</span>
            </h2>
            <div className="w-12 h-[1px] bg-primary mb-8" />
            <p className="font-body text-sm text-foreground/60 leading-relaxed mb-6">
              Niché sur la corniche de Casablanca, Mer à Boire est bien plus qu'un restaurant — c'est une invitation au voyage sensoriel. Notre chef revisite les trésors de l'Atlantique avec audace et finesse, sublimant chaque produit de la mer en une œuvre culinaire.
            </p>
            <p className="font-body text-sm text-foreground/60 leading-relaxed">
              L'ambiance se veut intime et sophistiquée : lumières tamisées, vue panoramique sur l'océan et une carte de cocktails signatures qui rendent hommage à l'esprit marin de notre maison.
            </p>
          </motion.div>

          {/* Right - Quote */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.9, delay: 0.2, ease: "easeOut" }}
            className="relative"
          >
            <div className="border border-border p-10 lg:p-14 relative">
              <span className="absolute -top-4 left-8 bg-background px-4 font-display text-6xl text-primary/30">"</span>
              <blockquote className="font-display text-xl sm:text-2xl italic text-foreground/80 leading-relaxed mb-6">
                La mer est tout ce que l'homme a de plus beau à contempler... et à déguster.
              </blockquote>
              <div className="w-8 h-[1px] bg-primary mb-4" />
              <p className="font-body text-xs tracking-[0.3em] uppercase text-primary">L'Esprit Mer à Boire</p>
            </div>

            {/* Decorative elements */}
            <div className="absolute -bottom-4 -right-4 w-24 h-24 border border-primary/10" />
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;


