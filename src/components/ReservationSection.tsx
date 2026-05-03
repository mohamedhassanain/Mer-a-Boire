import { motion, useInView } from "framer-motion";
import { useRef, useState, useEffect } from "react";
import { MapPin, Phone, Clock, Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const ReservationSection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const [loading, setLoading] = useState(false);
  const [reservationsEnabled, setReservationsEnabled] = useState(true);
  const [checkingStatus, setCheckingStatus] = useState(true);

  useEffect(() => {
    // 1. Charger le statut initial
    const checkReservationsStatus = async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "reservations_enabled")
        .single();

      if (!error && data) {
        setReservationsEnabled(data.value === "true");
      }
      setCheckingStatus(false);
    };
    checkReservationsStatus();

    // 2. Écouter les changements en temps réel
    const channel = supabase
      .channel("site_settings_realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "site_settings",
          filter: "key=eq.reservations_enabled",
        },
        (payload) => {
          const newValue = (payload.new as { value: string }).value;
          setReservationsEnabled(newValue === "true");
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
  const minDate = (() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  })();

  const maxDate = (() => {
    const now = new Date();
    const year = now.getFullYear();
    return `${year}-12-31`;
  })();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    date: minDate, // Par défaut à aujourd'hui
    time: "",
    guests: "2",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // 1. Sauvegarde directe dans la base de données Supabase
      const { error: dbError } = await supabase
        .from("reservations")
        .insert([
          {
            name: form.name,
            email: form.email,
            phone: form.phone,
            date: form.date,
            time: form.time,
            guests: form.guests,
            message: form.message,
          },
        ]);

      if (dbError) throw dbError;

      // 2. Envoi direct vers Google Sheets
      const googleSheetsUrl = import.meta.env.VITE_GOOGLE_SHEETS_URL;
      if (googleSheetsUrl) {
         try {
           await fetch(googleSheetsUrl, {
             method: "POST",
             mode: "no-cors", // Nécessaire pour les webhooks Google Apps Script en direct
             headers: { "Content-Type": "application/json" },
             body: JSON.stringify({
               name: form.name,
               email: form.email,
               phone: form.phone,
               date: form.date,
               time: form.time,
               guests: form.guests,
               message: form.message,
             }),
           });
         } catch (googleError) {
           console.error("Erreur Google Sheets:", googleError);
           // On ne bloque pas l'utilisateur si seul Google Sheets échoue
         }
      }

      toast.success("Réservation confirmée ! Vous recevrez un WhatsApp de confirmation.");
      setForm({
        name: "",
        email: "",
        phone: "",
        date: minDate,
        time: "",
        guests: "2",
        message: "",
      });

    } catch (error) {
      console.error("Erreur réservation:", error);
      toast.error("Erreur lors de la réservation. Veuillez réessayer ou nous appeler.");
    } finally {
      setLoading(false);
    }
  };

  const update = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  return (
    <section id="reservation" className="py-32 bg-card">
      <div ref={ref} className="max-w-6xl mx-auto px-6 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <p className="font-body text-xs tracking-[0.4em] uppercase text-primary mb-4">Votre Table</p>
          <h2 className="font-display text-4xl sm:text-5xl text-foreground mb-4">Réservation</h2>
          <div className="w-16 h-[1px] bg-primary mx-auto" />
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-16 lg:gap-24">

          {/* Form */}
          {!checkingStatus && !reservationsEnabled ? (
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={isInView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="flex flex-col items-center justify-center py-16 text-center space-y-6"
            >
              <div className="w-20 h-20 rounded-full border-2 border-primary/30 bg-primary/5 flex items-center justify-center">
                <Clock size={32} className="text-primary" />
              </div>
              <div className="space-y-3">
                <h3 className="font-display text-2xl text-foreground">Réservations temporairement fermées</h3>
                <p className="font-body text-sm text-foreground/50 max-w-md">
                  Nous ne prenons pas de réservations en ligne pour le moment. Veuillez nous appeler directement pour réserver votre table.
                </p>
              </div>
              <a
                href="tel:+212522XXXXXX"
                className="inline-flex items-center gap-2 px-8 py-3 border border-primary/30 text-primary font-body text-xs tracking-[0.2em] uppercase hover:bg-primary/10 transition-all duration-300"
              >
                <Phone size={14} />
                Nous appeler
              </a>
            </motion.div>
          ) : (
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, x: -30 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="space-y-6"
          >
            <div className="grid sm:grid-cols-2 gap-6">
              <div>
                <label className="font-body text-xs tracking-[0.15em] uppercase text-foreground/50 mb-2 block">
                  Nom complet
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  className="w-full bg-transparent border-b border-border py-3 font-body text-sm text-foreground focus:border-primary outline-none transition-colors"
                />
              </div>
              <div>
                <label className="font-body text-xs tracking-[0.15em] uppercase text-foreground/50 mb-2 block">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  className="w-full bg-transparent border-b border-border py-3 font-body text-sm text-foreground focus:border-primary outline-none transition-colors"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <div>
                <label className="font-body text-xs tracking-[0.15em] uppercase text-foreground/50 mb-2 block">
                  Téléphone
                </label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  className="w-full bg-transparent border-b border-border py-3 font-body text-sm text-foreground focus:border-primary outline-none transition-colors"
                />
              </div>
              <div>
                <label className="font-body text-xs tracking-[0.15em] uppercase text-foreground/50 mb-2 block">
                  Convives
                </label>
                <select
                  value={form.guests}
                  onChange={(e) => update("guests", e.target.value)}
                  className="w-full bg-transparent border-b border-border py-3 font-body text-sm text-foreground focus:border-primary outline-none transition-colors"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n} className="bg-card">
                      {n} {n === 1 ? "personne" : "personnes"}
                    </option>
                  ))}
                  <option value="9+" className="bg-card">9+ personnes</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <div>
                <label className="font-body text-xs tracking-[0.15em] uppercase text-foreground/50 mb-2 block">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => update("date", e.target.value)}
                  min={minDate}
                  max={maxDate}
                  className="w-full bg-transparent border-b border-border py-3 font-body text-sm text-foreground focus:border-primary outline-none transition-colors"
                />
              </div>
              <div>
                <label className="font-body text-xs tracking-[0.15em] uppercase text-foreground/50 mb-2 block">
                  Heure
                </label>
                <select
                  value={form.time}
                  onChange={(e) => update("time", e.target.value)}
                  required
                  className="w-full bg-transparent border-b border-border py-3 font-body text-sm text-foreground focus:border-primary outline-none transition-colors"
                >
                  <option value="" className="bg-card">Sélectionner</option>
                  {["12:00","12:30","13:00","13:30","14:00","19:00","19:30","20:00","20:30","21:00","21:30","22:00"].map((t) => (
                    <option key={t} value={t} className="bg-card">{t}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="font-body text-xs tracking-[0.15em] uppercase text-foreground/50 block">
                  Message (optionnel)
                </label>
                <span className="font-body text-[10px] text-foreground/30 uppercase tracking-[0.1em]">
                  {form.message.length} / 200
                </span>
              </div>
              <textarea
                value={form.message}
                onChange={(e) => update("message", e.target.value)}
                rows={3}
                maxLength={200}
                placeholder="Allergies, occasion spéciale, chaise haute..."
                className="w-full bg-transparent border-b border-border py-3 font-body text-sm text-foreground focus:border-primary outline-none transition-colors resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-12 py-4 bg-primary text-primary-foreground font-body text-xs tracking-[0.2em] uppercase hover:bg-primary/90 transition-all duration-300 mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Envoi en cours..." : "Réserver ma table"}
            </button>
          </motion.form>
          )}

          {/* Info */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="space-y-10"
          >
            <div>
              <h3 className="font-display text-2xl text-foreground mb-6">Informations Pratiques</h3>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <MapPin size={18} className="text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-body text-sm text-foreground mb-1">Adresse</p>
                    <p className="font-body text-xs text-foreground/50">Corniche Ain Diab, Casablanca, Maroc</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <Phone size={18} className="text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-body text-sm text-foreground mb-1">Téléphone</p>
                    <p className="font-body text-xs text-foreground/50">+212 5 22 XX XX XX</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <Mail size={18} className="text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-body text-sm text-foreground mb-1">Email</p>
                    <p className="font-body text-xs text-foreground/50">contact@meraboire.com</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <Clock size={18} className="text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-body text-sm text-foreground mb-1">Horaires</p>
                    <p className="font-body text-xs text-foreground/50">Lun – Dim : 12h00 – 15h00 / 19h00 – 00h00</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Map */}
            <div className="w-full aspect-video border border-border overflow-hidden">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d13300!2d-7.6701!3d33.5912!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zCasablanca!5e0!3m2!1sfr!2sma!4v1700000000000"
                width="100%"
                height="100%"
                style={{ border: 0, filter: "invert(0.9) hue-rotate(180deg) brightness(0.8) contrast(1.2)" }}
                allowFullScreen
                loading="lazy"
                title="Localisation Mer à Boire"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default ReservationSection;


