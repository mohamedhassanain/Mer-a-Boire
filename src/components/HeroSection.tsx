import { motion } from "framer-motion";
import heroBg from "@/assets/hero-bg.jpg";

const HeroSection = () => {
  return (
    <section id="accueil" className="relative h-screen flex items-center justify-center overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <img src={heroBg} alt="Mer à Boire restaurant" className="w-full h-full object-cover" width={1920} height={1080} />
        <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/40 to-background" />
      </div>

      {/* Content */}
      <div className="relative z-10 text-center px-6 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        >
          <p className="font-body text-xs tracking-[0.4em] uppercase text-primary mb-6">
            Casablanca · Restaurant & Bar
          </p>
          <h1 className="font-display text-5xl sm:text-7xl lg:text-8xl font-semibold text-foreground leading-[0.95] mb-6">
            Mer à <span className="italic text-primary">Boire</span>
          </h1>
          <div className="w-16 h-[1px] bg-primary mx-auto mb-6" />
          <p className="font-body text-sm sm:text-base text-foreground/60 tracking-wide max-w-lg mx-auto mb-10 leading-relaxed">
            Une expérience culinaire d'exception face à l'océan Atlantique.
            Saveurs raffinées, cocktails d'auteur & ambiance inoubliable.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.6, ease: "easeOut" }}
          className="flex flex-col sm:flex-row gap-4 justify-center"
        >
          <a
            href="#reservation"
            className="inline-block px-10 py-3.5 bg-primary text-primary-foreground font-body text-xs tracking-[0.2em] uppercase hover:bg-primary/90 transition-all duration-300"
          >
            Réserver
          </a>
          <a
            href="#carte"
            className="inline-block px-10 py-3.5 border border-primary/30 text-foreground font-body text-xs tracking-[0.2em] uppercase hover:border-primary hover:text-primary transition-all duration-300"
          >
            Découvrir
          </a>
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2, duration: 1 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <div className="w-[1px] h-12 bg-gradient-to-b from-primary/50 to-transparent animate-pulse" />
      </motion.div>
    </section>
  );
};

export default HeroSection;

