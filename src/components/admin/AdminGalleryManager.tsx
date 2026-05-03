import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Eye, EyeOff, ImagePlus, Info, Loader2, Trash2, Upload, UploadCloud } from "lucide-react";

type GalleryImage = {
  id: string;
  image_url: string;
  alt_text: string;
  sort_order: number;
  is_active: boolean;
};

const AdminGalleryManager = () => {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [altText, setAltText] = useState("");
  const [updatingImageId, setUpdatingImageId] = useState<string | null>(null);

  const imageCountLabel = useMemo(() => {
    const count = images.length;
    return `${count} visuel${count > 1 ? "s" : ""}`;
  }, [images.length]);

  const fetchImages = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("gallery_images")
      .select("id, image_url, alt_text, sort_order, is_active")
      .order("sort_order");

    if (data) setImages(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchImages();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);

    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage.from("gallery").upload(fileName, file);

    if (uploadError) {
      toast.error("Erreur lors du téléchargement");
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage.from("gallery").getPublicUrl(fileName);

    const { error: insertError } = await supabase.from("gallery_images").insert({
      image_url: urlData.publicUrl,
      alt_text: altText.trim(),
      sort_order: images.length,
      is_active: true,
    });

    if (insertError) {
      toast.error("Erreur lors de l'enregistrement");
      setUploading(false);
      return;
    }

    toast.success("Image ajoutée et visible sur le site");
    setAltText("");
    e.target.value = "";
    setUploading(false);
    fetchImages();
  };

  const toggleVisibility = async (image: GalleryImage) => {
    const nextValue = !image.is_active;
    setUpdatingImageId(image.id);

    const { error } = await supabase.from("gallery_images").update({ is_active: nextValue }).eq("id", image.id);

    if (error) {
      toast.error("Impossible de modifier la visibilité");
      setUpdatingImageId(null);
      return;
    }

    setImages((currentImages) =>
      currentImages.map((currentImage) =>
        currentImage.id === image.id ? { ...currentImage, is_active: nextValue } : currentImage
      )
    );

    toast.success(nextValue ? "Image rendue visible" : "Image masquée du site");
    setUpdatingImageId(null);
  };

  const deleteImage = async (id: string, imageUrl: string) => {
    const parts = imageUrl.split("/");
    const fileName = parts[parts.length - 1];

    const { error: storageError } = await supabase.storage.from("gallery").remove([fileName]);
    if (storageError) {
      toast.error("Erreur lors de la suppression du fichier");
      return;
    }

    const { error } = await supabase.from("gallery_images").delete().eq("id", id);

    if (error) {
      toast.error("Erreur");
      return;
    }
    toast.success("Image supprimée");
    fetchImages();
  };

  return (
    <div className="space-y-8">
      <div className="overflow-hidden rounded-3xl border border-border bg-card/40 shadow-[0_20px_80px_rgba(0,0,0,0.18)]">
        <div className="border-b border-border px-6 py-5 sm:px-8">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl border border-primary/20 bg-primary/10 p-3 text-primary">
              <UploadCloud size={20} />
            </div>
            <div className="space-y-1">
              <p className="font-body text-[11px] uppercase tracking-[0.28em] text-foreground/45">Galerie</p>
              <h2 className="font-display text-2xl text-foreground">Ajouter un nouveau visuel</h2>
              <p className="max-w-2xl font-body text-sm text-foreground/60">
                Téléchargez une image élégante pour enrichir la galerie. Ajoutez un texte alternatif clair
                pour améliorer la lisibilité interne et l’accessibilité du contenu.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 px-6 py-6 sm:px-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-2xl border border-dashed border-border bg-background/20 p-5">
            <label className="mb-3 block font-body text-xs uppercase tracking-[0.18em] text-foreground/50">
              Téléversement
            </label>
            <label
              className={`flex min-h-[170px] cursor-pointer flex-col items-center justify-center rounded-2xl border border-border bg-background/30 px-6 py-8 text-center transition-all hover:border-primary/40 hover:bg-background/50 ${uploading ? "pointer-events-none opacity-60" : ""}`}
            >
              <div className="mb-4 rounded-full border border-primary/20 bg-primary/10 p-4 text-primary">
                <ImagePlus size={22} />
              </div>
              <p className="font-body text-sm text-foreground">
                {uploading ? "Envoi de l’image en cours..." : "Cliquez pour sélectionner une image"}
              </p>
              <p className="mt-2 max-w-md font-body text-xs text-foreground/50">
                Formats recommandés : JPG, PNG ou WEBP. Privilégiez des visuels lumineux, bien cadrés et
                cohérents avec l’univers chic de la marque.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-body text-[11px] uppercase tracking-[0.14em] text-primary-foreground">
                <Upload size={14} />
                {uploading ? "Envoi..." : "Choisir une image"}
              </span>
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          </div>

          <div className="space-y-4 rounded-2xl border border-border bg-background/20 p-5">
            <div>
              <label className="mb-2 block font-body text-xs tracking-[0.15em] uppercase text-foreground/50">
                Texte alternatif
              </label>
              <input
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Ex. Détail d'une table élégamment dressée"
                className="w-full rounded-2xl border border-border bg-background/40 px-4 py-3 font-body text-sm text-foreground outline-none transition-colors placeholder:text-foreground/30 focus:border-primary"
              />
            </div>

            <div className="rounded-2xl border border-border bg-background/30 p-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 text-foreground/55">
                  <Info size={15} />
                </div>
                <p className="font-body text-xs leading-6 text-foreground/55">
                  Ce texte sert à décrire l’image. S’il est laissé vide, aucun texte ne sera affiché sur l’image.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-primary/15 bg-primary/5 px-4 py-3">
              <p className="font-body text-xs uppercase tracking-[0.14em] text-foreground/45">Collection</p>
              <p className="mt-1 font-display text-xl text-foreground">{imageCountLabel}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-body text-[11px] uppercase tracking-[0.28em] text-foreground/40">Médiathèque</p>
            <h3 className="font-display text-2xl text-foreground">Images publiées</h3>
          </div>
          {!loading && (
            <p className="font-body text-sm text-foreground/50">
              {imageCountLabel} dans la galerie
            </p>
          )}
        </div>

        {loading ? (
          <div className="rounded-3xl border border-border bg-card/30 px-6 py-16 text-center">
            <p className="font-body text-sm text-foreground/40">Chargement de la galerie...</p>
          </div>
        ) : images.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card/20 px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-border bg-background/40 text-foreground/55">
              <ImagePlus size={22} />
            </div>
            <h4 className="font-display text-xl text-foreground">Aucun visuel pour le moment</h4>
            <p className="mx-auto mt-2 max-w-md font-body text-sm text-foreground/45">
              Commencez par ajouter une première image pour donner plus de présence et d’élégance à la galerie.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {images.map((img, index) => {
              const visibleAlt = img.alt_text && img.alt_text !== "Image galerie" ? img.alt_text : "";
              const isUpdating = updatingImageId === img.id;

              return (
                <div
                  key={img.id}
                  className="group overflow-hidden rounded-3xl border border-border bg-card/40 shadow-[0_16px_50px_rgba(0,0,0,0.12)] transition-all duration-300 hover:-translate-y-1 hover:border-primary/25"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-background/40">
                    <img
                      src={img.image_url}
                      alt={visibleAlt}
                      className={`h-full w-full object-cover transition-all duration-500 group-hover:scale-[1.03] ${img.is_active ? "" : "opacity-55 grayscale-[0.2]"}`}
                    />
                    <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-background/70 to-transparent px-4 py-3">
                      <span className="rounded-full border border-white/10 bg-background/60 px-3 py-1 font-body text-[10px] uppercase tracking-[0.14em] text-foreground/70">
                        Visuel {index + 1}
                      </span>
                      <button
                        onClick={() => deleteImage(img.id, img.image_url)}
                        className="inline-flex items-center gap-2 rounded-full border border-destructive/20 bg-destructive/10 px-3 py-2 font-body text-[11px] uppercase tracking-[0.08em] text-destructive transition-all hover:bg-destructive hover:text-destructive-foreground"
                      >
                        <Trash2 size={14} />
                        Supprimer
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 p-4">
                    <div className="rounded-2xl border border-border bg-background/25 p-4">
                      <p className="font-body text-[10px] uppercase tracking-[0.16em] text-foreground/40">Texte alternatif</p>
                      {visibleAlt ? (
                        <p className="mt-2 break-words font-body text-sm text-foreground/80">
                          {visibleAlt}
                        </p>
                      ) : (
                        <p className="mt-2 font-body text-sm italic text-foreground/35">
                          Aucun texte alternatif
                        </p>
                      )}
                    </div>

                    <div className="rounded-2xl border border-border bg-background/20 px-4 py-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="font-body text-[10px] uppercase tracking-[0.16em] text-foreground/40">Visibilité</p>
                          <p className="mt-1 font-body text-sm text-foreground/75">
                            {img.is_active ? "Visible sur le site" : "Masquée sur le site"}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleVisibility(img)}
                          disabled={isUpdating}
                          aria-label={img.is_active ? "Masquer l'image du site" : "Afficher l'image sur le site"}
                          aria-pressed={img.is_active}
                          className={`relative inline-flex h-11 w-20 items-center rounded-full border transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-70 ${img.is_active ? "border-primary/30 bg-primary/90 shadow-[0_8px_24px_rgba(0,0,0,0.2)]" : "border-border bg-background/60"}`}
                        >
                          <span
                            className={`inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-black shadow-md transition-transform duration-300 ${img.is_active ? "translate-x-10" : "translate-x-1"}`}
                          >
                            {isUpdating ? (
                              <Loader2 size={15} className="animate-spin" />
                            ) : img.is_active ? (
                              <Eye size={15} />
                            ) : (
                              <EyeOff size={15} />
                            )}
                          </span>
                        </button>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-border/80 pt-3">
                        <div>
                          <p className="font-body text-[10px] uppercase tracking-[0.16em] text-foreground/40">Ordre</p>
                          <p className="mt-1 font-body text-sm text-foreground/75">{img.sort_order + 1}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-body text-[10px] uppercase tracking-[0.16em] text-foreground/40">Statut</p>
                          <p className={`mt-1 font-body text-sm ${img.is_active ? "text-emerald-400" : "text-amber-300"}`}>
                            {img.is_active ? "Actif" : "Masqué"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminGalleryManager;
