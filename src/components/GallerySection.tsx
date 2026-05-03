import { motion, useInView } from "framer-motion";
import { useRef, useEffect, useState } from "react";
import { Instagram } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface GalleryImage {
  id: string;
  image_url: string;
  alt_text: string | null;
  sort_order: number | null;
  is_active: boolean;
}

const GallerySection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchGallery = async () => {
      try {
        setIsLoading(true);
        setError("");

        const { data, error } = await supabase
          .from("gallery_images")
          .select("id, image_url, alt_text, sort_order, is_active")
          .eq("is_active", true)
          .order("sort_order");

        if (error) {
          throw error;
        }

        setImages((data ?? []).filter((image) => image.is_active));
      } catch (err) {
        console.error("Erreur lors du chargement de la galerie :", err);
        setImages([]);
        setError("Impossible de charger la galerie pour le moment.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchGallery();
  }, []);

  const getSpan = (index: number) => {
    if (index === 2) return "col-span-1 row-span-2";
    return "col-span-1 row-span-1";
  };

  return (
    <section id="galerie" className="py-32">
      <div ref={ref} className="max-w-7xl mx-auto px-6 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <p className="font-body text-xs tracking-[0.4em] uppercase text-primary mb-4">Ambiance</p>
          <h2 className="font-display text-4xl sm:text-5xl text-foreground mb-4">Galerie</h2>
          <div className="w-16 h-[1px] bg-primary mx-auto" />
        </motion.div>

        {isLoading ? (
          <div className="text-center py-16">
            <p className="font-body text-foreground/70 tracking-[0.1em] uppercase">
              Chargement de la galerie...
            </p>
          </div>
        ) : error ? (
          <div className="text-center py-16">
            <p className="font-body text-destructive tracking-[0.05em]">{error}</p>
          </div>
        ) : images.length === 0 ? (
          <div className="text-center py-16">
            <p className="font-body text-foreground/70 tracking-[0.05em]">
              Aucune image n'est disponible dans la galerie pour le moment.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
            {images.map((img, i) => {
              const visibleAlt = img.alt_text && img.alt_text !== "Image galerie" ? img.alt_text : "";

              return (
                <motion.div
                  key={img.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={isInView ? { opacity: 1, scale: 1 } : {}}
                  transition={{ duration: 0.6, delay: i * 0.1 }}
                  className={`${getSpan(i)} group relative overflow-hidden`}
                >
                  <img
                    src={img.image_url}
                    alt={visibleAlt}
                    loading="lazy"
                    width={800}
                    height={800}
                    className="w-full h-full object-cover aspect-square transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-background/0 group-hover:bg-background/50 transition-all duration-500 flex items-center justify-center">
                    {visibleAlt ? (
                      <p className="font-display text-sm text-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-500 tracking-wider">
                        {visibleAlt}
                      </p>
                    ) : null}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="text-center mt-12"
        >
          <a
            href="https://www.instagram.com/meraboire/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 px-8 py-3 border border-primary/30 text-foreground/70 hover:text-primary hover:border-primary font-body text-xs tracking-[0.2em] uppercase transition-all duration-300"
          >
            <Instagram size={16} />
            Suivez-nous sur Instagram
          </a>
        </motion.div>
      </div>
    </section>
  );
};

export default GallerySection;
