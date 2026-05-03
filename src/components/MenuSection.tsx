import { motion, useInView } from "framer-motion";
import { useMemo, useRef, useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

type MenuCategory = {
  id: string;
  name: string;
  sort_order: number | null;
};

type MenuItem = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: string | number | null;
  image_url: string | null;
  sort_order: number | null;
};

const formatPrice = (price: string | number | null) => {
  if (price === null || price === undefined || price === "") return null;

  const numericPrice = typeof price === "number" ? price : Number(price);

  if (Number.isNaN(numericPrice)) {
    return price;
  }

  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(numericPrice);
};

const resolveMenuItemImageUrl = (imageUrl: string | null) => {
  if (!imageUrl) return null;
  return imageUrl.includes("/storage/v1/object/menu-items/")
    ? imageUrl.replace("/storage/v1/object/menu-items/", "/storage/v1/object/public/menu-items/")
    : imageUrl;
};

const MenuSection = () => {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [active, setActive] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  useEffect(() => {
    const fetchMenu = async () => {
      setLoading(true);
      setError("");

      const [{ data: cats, error: categoriesError }, { data: menuItems, error: itemsError }] = await Promise.all([
        supabase.from("menu_categories").select("id, name, sort_order").order("sort_order"),
        supabase.from("menu_items").select("id, category_id, name, description, price, image_url, sort_order").order("sort_order"),
      ]);

      if (categoriesError || itemsError) {
        setCategories([]);
        setItems([]);
        setActive("");
        setError("Impossible de charger la carte pour le moment.");
        setLoading(false);
        return;
      }

      const fetchedCategories = cats ?? [];
      const fetchedItems = menuItems ?? [];

      setCategories(fetchedCategories);
      setItems(fetchedItems);
      setActive((currentActive) =>
        currentActive && fetchedCategories.some((category) => category.id === currentActive)
          ? currentActive
          : fetchedCategories[0]?.id ?? ""
      );
      setLoading(false);
    };

    fetchMenu();
  }, []);
  
  const currentItems = useMemo(() => {
    if (!active) return [];
    return items.filter((item) => item.category_id === active);
  }, [active, items]);

  return (
    <section id="carte" className="py-32 bg-card">
      <div ref={ref} className="max-w-5xl mx-auto px-6 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <p className="font-body text-xs tracking-[0.4em] uppercase text-primary mb-4">Gastronomie</p>
          <h2 className="font-display text-4xl sm:text-5xl text-foreground mb-4">La Carte</h2>
          <div className="w-16 h-[1px] bg-primary mx-auto" />
        </motion.div>

        {loading ? (
          <div className="text-center py-16">
            <p className="font-body text-sm tracking-wide text-foreground/50">Chargement de la carte...</p>
          </div>
        ) : error ? (
          <div className="text-center py-16">
            <p className="font-body text-sm tracking-wide text-destructive">{error}</p>
          </div>
        ) : categories.length === 0 ? (
          <div className="text-center py-16">
            <p className="font-body text-sm tracking-wide text-foreground/50">
              Aucune catégorie n'est disponible pour le moment.
            </p>
          </div>
        ) : (
          <>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="flex flex-wrap justify-center gap-3 mb-16"
            >
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActive(cat.id)}
                  className={`font-body text-xs tracking-[0.15em] uppercase px-6 py-2.5 border transition-all duration-300 ${
                    active === cat.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-foreground/50 hover:border-primary/50 hover:text-foreground"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </motion.div>

            <div className="space-y-0">
              {currentItems.length > 0 ? (
                currentItems.map((item, i) => {
                  const resolvedImageUrl = resolveMenuItemImageUrl(item.image_url);

                  return (
                    <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: i * 0.1 }}
                    className="group border-b border-border/50 py-7 flex items-center justify-between gap-4"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-primary/20 bg-white/5">
                        {resolvedImageUrl ? (
                          <img
                            src={resolvedImageUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 flex flex-col justify-center">
                        <h3 className="font-display text-lg text-foreground group-hover:text-primary transition-colors duration-300 mb-1">
                          {item.name}
                        </h3>
                        <p className="font-body text-sm text-foreground/50 tracking-wide leading-relaxed">
                          {item.description || ""}
                        </p>
                      </div>
                    </div>

                    <span className="font-display text-lg text-primary shrink-0">
                      {formatPrice(item.price) ?? "—"}
                      <span className="text-xs text-foreground/30"> MAD</span>
                    </span>
                  </motion.article>
                  );
                })
              ) : (
                <div className="text-center py-8">
                  <p className="font-body text-sm tracking-wide text-foreground/50">
                    Aucun plat n'est disponible dans cette catégorie.
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default MenuSection;

