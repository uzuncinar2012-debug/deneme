import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Loader2, Sparkles, Wand2, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { aiFabricMatch, getAiState } from "@/lib/ai-fns";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import ProductCard from "@/components/marketplace/ProductCard";
import EmptyState from "@/components/common/EmptyState";
import { COLORS, FABRIC_CATEGORIES } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_site/ai-kumas")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Yapay Zekâ ile Kumaş Bul — Kumaşça" },
      { name: "description", content: "Kumaş fotoğrafı yükle veya ihtiyacını yaz; yapay zekâ stoklardan en uygun eşleşmeleri bulsun." },
    ],
  }),
  component: AiSearchPage,
});

const inputCls = "w-full rounded-xl border border-border bg-card px-3 py-2.5 text-[13px] outline-none focus:border-primary/40";

function AiSearchPage() {
  const { isAuthenticated, isLoadingAuth, navigateToLogin } = useAuth();
  const fetchState = useServerFn(getAiState);
  const runMatch = useServerFn(aiFabricMatch);

  const [state, setState] = useState(null);
  const [query, setQuery] = useState("");
  const [criteria, setCriteria] = useState({});
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchState().then(setState).catch(() => setState(null));
  }, [isAuthenticated, fetchState]);

  const pickFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 6 * 1024 * 1024) {
      toast.error("Görsel en fazla 6 MB olabilir");
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigateToLogin();
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      let image_uri;
      if (file) {
        const uploaded = await base44.integrations.Core.UploadPrivateFile({ file });
        image_uri = uploaded.file_uri;
      }
      const res = await runMatch({
        data: {
          query,
          image_uri,
          category: criteria.category || undefined,
          color: criteria.color || undefined,
          gsm: criteria.gsm ? Number(criteria.gsm) : undefined,
          width_cm: criteria.width_cm ? Number(criteria.width_cm) : undefined,
          min_meters: criteria.min_meters ? Number(criteria.min_meters) : undefined,
        },
      });
      setResult(res);
      setState((prev) => (prev ? { ...prev, remaining: res.credits, imageUploads: res.imageUsed ? prev.imageUploads + 1 : prev.imageUploads } : prev));
    } catch (error) {
      toast.error(error?.message || "Arama tamamlanamadı");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="wrap py-12">
      <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-card px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] text-primary">
            <Sparkles className="h-3.5 w-3.5" /> Yapay zekâ destekli eşleştirme
          </span>
          <h1 className="mt-5 font-display text-[36px] leading-[1.06] sm:text-[46px]">
            İhtiyacını yaz,<br />
            <span className="text-primary">kumaşı bulalım.</span>
          </h1>
          <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-muted-foreground">
            “Siyah pamuk kumaş, 160 gram, en az 100 metre” gibi yaz ya da elindeki kumaşın fotoğrafını yükle.
            Yapay zekâ aktif stokları tarar, en yakın eşleşmeleri gerekçeleriyle listeler.
          </p>

          <form onSubmit={submit} className="mt-8 rounded-[26px] border border-border/70 bg-card p-6">
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Ne arıyorsun?</label>
            <textarea
              rows={3}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Örn. 150 cm eninde, koyu yeşil keten karışım, 200 gram civarı, 50 metre"
              className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13.5px] outline-none focus:border-primary/40"
            />

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Tür</label>
                <select className={`mt-1 ${inputCls}`} value={criteria.category || ""} onChange={(e) => setCriteria({ ...criteria, category: e.target.value })}>
                  <option value="">Belirtilmedi</option>
                  {FABRIC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Renk</label>
                <select className={`mt-1 ${inputCls}`} value={criteria.color || ""} onChange={(e) => setCriteria({ ...criteria, color: e.target.value })}>
                  <option value="">Belirtilmedi</option>
                  {COLORS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Gramaj</label>
                <input type="number" className={`mt-1 ${inputCls}`} value={criteria.gsm || ""} onChange={(e) => setCriteria({ ...criteria, gsm: e.target.value })} />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">En (cm)</label>
                <input type="number" className={`mt-1 ${inputCls}`} value={criteria.width_cm || ""} onChange={(e) => setCriteria({ ...criteria, width_cm: e.target.value })} />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">İhtiyaç (m)</label>
                <input type="number" className={`mt-1 ${inputCls}`} value={criteria.min_meters || ""} onChange={(e) => setCriteria({ ...criteria, min_meters: e.target.value })} />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Fotoğraf</label>
                <label className={`mt-1 flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-background px-3 py-2.5 text-[12px] text-muted-foreground ${preview ? "border-primary/40 text-primary" : ""}`}>
                  <ImagePlus className="h-3.5 w-3.5" />
                  {file ? "Değiştir" : "Görsel yükle"}
                  <input type="file" accept="image/*" className="hidden" onChange={pickFile} />
                </label>
              </div>
            </div>

            {preview && (
              <div className="mt-3 flex items-center gap-3 rounded-xl bg-secondary/40 p-2">
                <img src={preview} alt="Yüklenen kumaş" className="h-14 w-14 rounded-lg object-cover" />
                <p className="flex-1 text-[12px] text-muted-foreground">Görsel yalnızca analiz için kullanılır, herkese açık yayınlanmaz.</p>
                <button type="button" onClick={() => { setFile(null); setPreview(null); }} className="rounded-full p-1.5 hover:bg-card">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11.5px] text-muted-foreground">
                {isAuthenticated
                  ? state?.premium
                    ? "Premium: sınırsız arama"
                    : `Kalan günlük kredi: ${state?.remaining ?? "—"}`
                  : "Arama yapmak için giriş yapın"}
              </p>
              <Button type="submit" size="lg" className="rounded-full px-6" disabled={busy || (!query.trim() && !file)}>
                {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                {busy ? "Analiz ediliyor…" : "Kumaş eşleştir"}
              </Button>
            </div>
          </form>

          {busy && (
            <div className="mt-8 rounded-[22px] border border-border/70 bg-card p-6">
              <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Stoklar taranıyor, en uygun eşleşmeler hesaplanıyor…
              </div>
            </div>
          )}

          {result && !result.empty && (
            <div className="mt-8">
              {result.analysis && (
                <div className="rounded-[22px] border border-dashed border-primary/30 bg-secondary/30 p-5">
                  <p className="flex items-center gap-2 text-[11.5px] font-medium uppercase tracking-[0.12em] text-primary">
                    <Sparkles className="h-3.5 w-3.5" /> Görsel / metin analizi — tahminidir
                  </p>
                  <p className="mt-2 text-[13.5px] leading-relaxed">{result.summary}</p>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-muted-foreground">
                    {result.analysis.fabric_type && <span>Tür: {result.analysis.fabric_type}</span>}
                    {result.analysis.color && <span>Renk: {result.analysis.color}</span>}
                    {result.analysis.texture && <span>Doku: {result.analysis.texture}</span>}
                    {result.analysis.pattern && <span>Desen: {result.analysis.pattern}</span>}
                  </div>
                  <p className="mt-3 text-[11px] text-muted-foreground">
                    Yapay zekâ tahminleri satıcı beyanı yerine geçmez; kumaş kalitesi garantisi değildir.
                  </p>
                </div>
              )}

              {result.matches?.length > 0 ? (
                <>
                  <h2 className="mt-8 font-display text-[22px]">En uygun eşleşmeler</h2>
                  <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {result.matches.map((p) => (
                      <div key={p.id}>
                        <ProductCard product={p} />
                        <div className="mt-2 rounded-xl bg-secondary/40 px-3 py-2">
                          <p className="text-[11px] font-medium text-primary">%{p.ai_score} uygunluk</p>
                          <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">{p.ai_reason}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <EmptyState
                  icon={Sparkles}
                  title="Uygun eşleşme bulunamadı"
                  description="Kriterleri genişletmeyi veya farklı bir kumaş türü denemeyi deneyin."
                />
              )}

              {result.alternatives?.length > 0 && (
                <>
                  <h2 className="mt-10 font-display text-[22px]">Alternatif öneriler</h2>
                  <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    {result.alternatives.map((p) => <ProductCard key={p.id} product={p} />)}
                  </div>
                </>
              )}
            </div>
          )}

          {result?.empty && <EmptyState icon={Sparkles} title="Henüz eşleştirilecek ilan yok" description={result.summary} />}
        </div>

        <aside className="space-y-4">
          <div className="rounded-[22px] border border-border/70 bg-card p-6">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Yapay zekâ kredisi</p>
            {isAuthenticated ? (
              <>
                <p className="mt-2 font-display text-[32px] leading-none text-primary">
                  {state?.premium ? "∞" : state?.remaining ?? "—"}
                </p>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  {state?.premium ? "Premium üyelik: sınırsız arama ve görsel" : `günlük ${state?.limit ?? 7} krediden kalan`}
                </p>
                {!state?.premium && (
                  <p className="mt-2 text-[11.5px] text-muted-foreground">
                    Bugün kullanılan: {state?.used ?? 0} · görsel: {state?.imageUploads ?? 0}/{state?.imageLimit ?? 3}
                  </p>
                )}
                <div className="mt-4 space-y-2">
                  <Button asChild className="w-full rounded-full">
                    <Link to="/kredi">Ek kredi al</Link>
                  </Button>
                  {!state?.premium && (
                    <Button asChild variant="outline" className="w-full rounded-full">
                      <Link to="/premium">Premium'a geç</Link>
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <Button className="mt-3 w-full rounded-full" onClick={navigateToLogin}>
                Giriş yap ve dene
              </Button>
            )}
          </div>

          <div className="rounded-[22px] bg-primary p-6 text-primary-foreground">
            <p className="text-[11px] uppercase tracking-[0.14em] text-primary-foreground/60">Nasıl çalışır</p>
            <ul className="mt-3 space-y-2.5 text-[12.5px] leading-relaxed text-primary-foreground/80">
              <li>1. İhtiyacını doğal dille yaz veya fotoğraf yükle.</li>
              <li>2. Yapay zekâ aktif stokları teknik özelliklerle karşılaştırır.</li>
              <li>3. Eşleşmeleri gerekçe ve uygunluk puanıyla görürsün.</li>
              <li>4. Numune isteyerek kumaşı elinde test edebilirsin.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}