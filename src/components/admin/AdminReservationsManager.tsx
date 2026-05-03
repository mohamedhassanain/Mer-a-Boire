import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Calendar, Clock, Users, Phone, Mail, MessageSquare, Trash2, Search, Filter, Power, X } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { motion, AnimatePresence } from "framer-motion";

type Reservation = {
  id: string;
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  guests: string;
  message: string | null;
  created_at: string;
};

const AdminReservationsManager = () => {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [reservationsEnabled, setReservationsEnabled] = useState(true);
  const [togglingStatus, setTogglingStatus] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<string | null>(null);

  const fetchReservations = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("reservations")
      .select("*")
      .order("date", { ascending: false });

    if (error) {
      toast.error("Erreur lors de la récupération des réservations");
    } else {
      setReservations(data || []);
    }
    setLoading(false);
  };

  const fetchToggleStatus = async () => {
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "reservations_enabled")
      .single();

    if (!error && data) {
      setReservationsEnabled(data.value === "true");
    }
  };

  useEffect(() => {
    fetchReservations();
    fetchToggleStatus();

    // Écouter les nouvelles réservations en temps réel
    const channel = supabase
      .channel("reservations_realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "reservations",
        },
        () => {
          fetchReservations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const toggleReservations = async () => {
    setTogglingStatus(true);
    const newValue = !reservationsEnabled;

    const { error } = await supabase
      .from("site_settings")
      .upsert({
        key: "reservations_enabled",
        value: newValue ? "true" : "false",
        updated_at: new Date().toISOString(),
      });

    if (error) {
      toast.error("Erreur lors de la mise à jour du statut");
    } else {
      setReservationsEnabled(newValue);
      toast.success(
        newValue
          ? "✅ Les réservations sont maintenant ouvertes"
          : "🔒 Les réservations sont maintenant fermées"
      );
    }
    setTogglingStatus(false);
  };

  const deleteReservation = async (id: string) => {
    if (!confirm("Voulez-vous vraiment supprimer cette réservation ?")) return;

    const { error } = await supabase.from("reservations").delete().eq("id", id);

    if (error) {
      toast.error("Erreur lors de la suppression");
    } else {
      toast.success("Réservation supprimée");
      fetchReservations();
    }
  };

  const filteredReservations = reservations.filter((res) =>
    res.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    res.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    res.phone.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      {/* Toggle réservations */}
      <div className={`flex items-center justify-between rounded-2xl border px-6 py-4 backdrop-blur-sm transition-all duration-300 ${
        reservationsEnabled
          ? "border-emerald-500/20 bg-emerald-500/5"
          : "border-red-500/20 bg-red-500/5"
      }`}>
        <div className="flex items-center gap-4">
          <div className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-300 ${
            reservationsEnabled
              ? "bg-emerald-500/15 text-emerald-400"
              : "bg-red-500/15 text-red-400"
          }`}>
            <Power size={18} />
          </div>
          <div>
            <p className="font-body text-sm font-medium text-foreground">
              {reservationsEnabled ? "Réservations ouvertes" : "Réservations fermées"}
            </p>
            <p className="font-body text-xs text-foreground/40">
              {reservationsEnabled
                ? "Les clients peuvent réserver en ligne"
                : "Le formulaire de réservation est désactivé pour les clients"}
            </p>
          </div>
        </div>

        <button
          onClick={toggleReservations}
          disabled={togglingStatus}
          className={`relative h-8 w-14 rounded-full border transition-all duration-300 focus:outline-none disabled:opacity-50 ${
            reservationsEnabled
              ? "border-emerald-500/30 bg-emerald-500/20"
              : "border-red-500/30 bg-red-500/20"
          }`}
        >
          <span
            className={`absolute top-1 h-6 w-6 rounded-full shadow-md transition-all duration-300 ${
              reservationsEnabled
                ? "left-7 bg-emerald-400"
                : "left-1 bg-red-400"
            }`}
          />
        </button>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/30" size={18} />
          <input
            type="text"
            placeholder="Rechercher un client, email ou téléphone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-2xl border border-white/10 bg-white/[0.03] pl-12 pr-4 py-3 font-body text-sm text-foreground outline-none transition-all placeholder:text-foreground/30 focus:border-primary/40 focus:bg-white/[0.05]"
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-2 flex items-center gap-2">
            <span className="font-body text-[10px] uppercase tracking-[0.1em] text-foreground/40">Total :</span>
            <span className="font-display text-lg text-primary">{filteredReservations.length}</span>
          </div>
          <button
            onClick={fetchReservations}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-foreground/60 hover:text-primary transition-colors"
          >
            <Filter size={18} />
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.03] backdrop-blur-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.02]">
                <th className="px-6 py-4 font-body text-[11px] uppercase tracking-[0.2em] text-foreground/45">Client</th>
                <th className="px-6 py-4 font-body text-[11px] uppercase tracking-[0.2em] text-foreground/45">Date & Heure</th>
                <th className="px-6 py-4 font-body text-[11px] uppercase tracking-[0.2em] text-foreground/45">Convives</th>
                <th className="px-6 py-4 font-body text-[11px] uppercase tracking-[0.2em] text-foreground/45">Message</th>
                <th className="px-6 py-4 font-body text-[11px] uppercase tracking-[0.2em] text-foreground/45 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-foreground/40 font-body text-sm italic">
                    Chargement des réservations...
                  </td>
                </tr>
              ) : filteredReservations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-foreground/40 font-body text-sm italic">
                    Aucune réservation trouvée.
                  </td>
                </tr>
              ) : (
                filteredReservations.map((res) => (
                  <tr key={res.id} className="group transition-colors hover:bg-white/[0.02]">
                    <td className="px-6 py-5">
                      <div className="space-y-1">
                        <p className="font-body text-sm font-medium text-foreground">{res.name}</p>
                        <div className="flex flex-col gap-1">
                          <a href={`tel:${res.phone}`} className="flex items-center gap-2 text-[11px] text-foreground/40 hover:text-primary">
                            <Phone size={10} /> {res.phone}
                          </a>
                          <a href={`mailto:${res.email}`} className="flex items-center gap-2 text-[11px] text-foreground/40 hover:text-primary">
                            <Mail size={10} /> {res.email}
                          </a>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm text-foreground">
                          <Calendar size={14} className="text-primary" />
                          {format(new Date(res.date), "dd MMM yyyy", { locale: fr })}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-foreground/40">
                          <Clock size={10} />
                          {res.time}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs text-primary">
                        <Users size={12} />
                        {res.guests} {parseInt(res.guests) > 1 ? "pers." : "pers."}
                      </div>
                    </td>
                    <td className="px-6 py-5 max-w-[200px]">
                      {res.message ? (
                        <div 
                          className="flex items-start gap-2 cursor-pointer group/msg transition-colors hover:bg-white/5 p-2 rounded-xl"
                          onClick={() => setSelectedMessage(res.message)}
                        >
                          <MessageSquare size={14} className="mt-0.5 shrink-0 text-foreground/30 group-hover/msg:text-primary transition-colors" />
                          <p className="line-clamp-2 font-body text-xs leading-relaxed text-foreground/50 group-hover/msg:text-foreground/80 transition-colors">
                            {res.message}
                          </p>
                        </div>
                      ) : (
                        <span className="font-body text-[10px] italic text-foreground/20">Aucun message</span>
                      )}
                    </td>
                    <td className="px-6 py-5 text-right">
                      <button
                        onClick={() => deleteReservation(res.id)}
                        className="rounded-xl border border-transparent p-2.5 text-foreground/20 transition-all hover:border-destructive/20 hover:bg-destructive/10 hover:text-destructive group-hover:text-foreground/40"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Message Modal */}
      <AnimatePresence>
        {selectedMessage && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedMessage(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg overflow-hidden rounded-[32px] border border-white/10 bg-[#0A0A0A] p-8 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <MessageSquare size={20} />
                  </div>
                  <h3 className="font-display text-xl tracking-wider text-foreground uppercase">Note du client</h3>
                </div>
                <button
                  onClick={() => setSelectedMessage(null)}
                  className="rounded-full border border-white/10 bg-white/5 p-2 text-foreground/40 transition-colors hover:bg-white/10 hover:text-foreground"
                >
                  <X size={20} />
                </button>
              </div>
              
              <div className="max-h-[60vh] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                <p className="font-body text-base leading-relaxed text-foreground/70 whitespace-pre-wrap">
                  {selectedMessage}
                </p>
              </div>

              <div className="mt-8 flex justify-end">
                <button
                  onClick={() => setSelectedMessage(null)}
                  className="rounded-2xl border border-primary/20 bg-primary/10 px-6 py-3 font-body text-xs uppercase tracking-widest text-primary transition-all hover:bg-primary/20"
                >
                  Fermer
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminReservationsManager;
