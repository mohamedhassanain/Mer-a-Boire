import { Instagram, Facebook, Phone } from "lucide-react";

const FooterSection = () => {
  return (
    <footer className="border-t border-border py-16">
      <div className="max-w-6xl mx-auto px-6 lg:px-12">
        <div className="grid md:grid-cols-3 gap-12 items-start mb-12">
          {/* Logo */}
          <div>
            <h3 className="font-display text-2xl tracking-[0.2em] text-primary mb-4">MER À BOIRE</h3>
            <p className="font-body text-xs text-foreground/40 leading-relaxed">
              Restaurant & Bar d'exception<br />
              Corniche Ain Diab, Casablanca
            </p>
          </div>

          {/* Links */}
          <div className="flex flex-col gap-3">
            <p className="font-body text-xs tracking-[0.2em] uppercase text-foreground/50 mb-2">Navigation</p>
            {["Accueil", "Notre Histoire", "La Carte", "Galerie", "Réservation"].map((link) => (
              <a
                key={link}
                href={`#${link === "Accueil" ? "accueil" : link === "Notre Histoire" ? "histoire" : link === "La Carte" ? "carte" : link === "Galerie" ? "galerie" : "reservation"}`}
                className="font-body text-xs text-foreground/40 hover:text-primary transition-colors duration-300"
              >
                {link}
              </a>
            ))}
          </div>

          {/* Social */}
          <div>
            <p className="font-body text-xs tracking-[0.2em] uppercase text-foreground/50 mb-4">Suivez-nous</p>
            <div className="flex gap-4">
              <a
                href="https://www.instagram.com/meraboire/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 border border-border flex items-center justify-center text-foreground/40 hover:text-primary hover:border-primary transition-all duration-300"
              >
                <Instagram size={16} />
              </a>
              <a
                href="#"
                className="w-10 h-10 border border-border flex items-center justify-center text-foreground/40 hover:text-primary hover:border-primary transition-all duration-300"
              >
                <Facebook size={16} />
              </a>
              <a
                href="tel:+212522000000"
                className="w-10 h-10 border border-border flex items-center justify-center text-foreground/40 hover:text-primary hover:border-primary transition-all duration-300"
              >
                <Phone size={16} />
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-border pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="font-body text-[10px] text-foreground/30 tracking-wider">
            © {new Date().getFullYear()} MER À BOIRE — TOUS DROITS RÉSERVÉS
          </p>
          <p className="font-body text-[10px] text-foreground/20 tracking-wider">
            Casablanca, Maroc
          </p>
        </div>
      </div>
    </footer>
  );
};

export default FooterSection;

