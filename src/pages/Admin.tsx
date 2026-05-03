import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import AdminMenuManager from "@/components/admin/AdminMenuManager";
import AdminGalleryManager from "@/components/admin/AdminGalleryManager";
import AdminReservationsManager from "@/components/admin/AdminReservationsManager";
import { LogOut, UtensilsCrossed, Image, ShieldCheck, ArrowUpRight, CalendarCheck } from "lucide-react";

const Admin = () => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"menu" | "gallery" | "reservations">("menu");
  const navigate = useNavigate();

  useEffect(() => {
    const checkAdmin = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        navigate("/admin-login");
        return;
      }

      setLoading(false);
    };

    checkAdmin();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") navigate("/admin-login");
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Déconnecté");
    navigate("/admin-login");
  };

  const tabs = [
    {
      id: "menu" as const,
      label: "La Carte",
      description: "Gérer les catégories, plats et boissons",
      icon: UtensilsCrossed,
    },
    {
      id: "gallery" as const,
      label: "Galerie",
      description: "Mettre à jour les visuels du restaurant",
      icon: Image,
    },
    {
      id: "reservations" as const,
      label: "Réservations",
      description: "Gérer les demandes de table en attente",
      icon: CalendarCheck,
    },
  ];

  const activeTabData = tabs.find((tab) => tab.id === activeTab);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="rounded-2xl border border-border bg-card/40 px-6 py-5 shadow-sm backdrop-blur-sm">
          <p className="font-body text-sm text-foreground/50">Chargement de l’espace admin...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border/80 bg-card/20 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5">
                <ShieldCheck size={14} className="text-primary" />
                <span className="font-body text-[10px] uppercase tracking-[0.24em] text-primary/80">
                  Espace administrateur
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-4">
                <h1 className="font-display text-2xl tracking-[0.24em] text-primary sm:text-3xl">
                  MER À BOIRE
                </h1>
                <span className="rounded-full border border-border bg-background/60 px-3 py-1 font-body text-[10px] uppercase tracking-[0.24em] text-foreground/40">
                  Tableau de bord
                </span>
              </div>
              <p className="max-w-2xl font-body text-sm leading-relaxed text-foreground/55">
                Gérez facilement le contenu du site, la carte et les visuels depuis une interface claire et élégante.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-2.5 font-body text-xs uppercase tracking-[0.16em] text-foreground/60 transition-all hover:border-primary/30 hover:text-primary"
            >
              Voir le site
              <ArrowUpRight size={14} />
            </a>
            <a
              href="https://docs.google.com/spreadsheets/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-2.5 font-body text-xs uppercase tracking-[0.16em] text-foreground/60 transition-all hover:border-primary/30 hover:text-primary"
            >
              Voir Google Sheet
              <ArrowUpRight size={14} />
            </a>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-2.5 font-body text-xs uppercase tracking-[0.16em] text-foreground/60 transition-all hover:border-destructive/30 hover:text-destructive"
            >
              <LogOut size={14} />
              Déconnexion
            </button>
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl px-6 py-8 md:py-10">
        <div className="mb-8 rounded-3xl border border-border bg-card/30 p-3 shadow-sm backdrop-blur-sm">
          <div className="grid gap-3 md:grid-cols-3">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`group flex w-full items-start gap-4 rounded-2xl border px-4 py-4 text-left transition-all ${
                    isActive
                      ? "border-primary/30 bg-primary/10 shadow-[0_0_0_1px_rgba(212,175,55,0.08)]"
                      : "border-transparent bg-background/40 hover:border-border hover:bg-background/70"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isActive
                        ? "border-primary/30 bg-primary/15 text-primary"
                        : "border-border bg-background/70 text-foreground/45 group-hover:text-foreground/70"
                    }`}
                  >
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-body text-xs uppercase tracking-[0.18em] ${
                          isActive ? "text-primary" : "text-foreground/70"
                        }`}
                      >
                        {tab.label}
                      </span>
                    </div>
                    <p className="font-body text-sm leading-relaxed text-foreground/50">
                      {tab.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <section className="rounded-[2rem] border border-border bg-card/20 p-5 shadow-sm backdrop-blur-sm sm:p-6 lg:p-8">
          <div className="mb-6 flex flex-col gap-2 border-b border-border/80 pb-5">
            <p className="font-body text-[10px] uppercase tracking-[0.24em] text-foreground/35">
              Section active
            </p>
            <h2 className="font-display text-xl tracking-[0.14em] text-foreground">
              {activeTabData?.label}
            </h2>
            <p className="font-body text-sm text-foreground/50">
              {activeTabData?.description}
            </p>
          </div>

          <div>
            {activeTab === "menu" ? (
              <AdminMenuManager />
            ) : activeTab === "gallery" ? (
              <AdminGalleryManager />
            ) : (
              <AdminReservationsManager />
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default Admin;
