'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowRight, BarChart3, BookOpen, Calculator, ChartNoAxesCombined, Check, Download, Eye,
  FileBarChart, Lock, Map, MapPin, Menu, Recycle, Scale, SlidersHorizontal, Sparkles, X,
  type LucideIcon,
} from 'lucide-react'
import { profiles, PROFILE_KEY, START_PAGE_KEY, type Profile } from '@/lib/profiles'

const steps = [
  { title: 'Recenser le terrain', owner: 'Exploitation · Planification', detail: 'Les points de collecte, leurs capacités et les ménages accessibles sont renseignés par commune pour constituer la base de travail.', page: 'Points de collecte' },
  { title: 'Simuler la rentabilité', owner: 'Analyse financière', detail: 'Pour chaque point, l’étude calcule en direct recettes, charges, seuil de rentabilité et retour sur investissement à partir d’hypothèses explicites.', page: 'Simulations & études' },
  { title: 'Comparer les scénarios', owner: 'Analyse · Direction', detail: 'Les hypothèses pessimiste, réaliste et optimiste sont mises côte à côte pour mesurer la marge de sécurité du modèle.', page: 'Scénarios' },
  { title: 'Décider du déploiement', owner: 'Direction générale', detail: 'Les communes prioritaires et les investissements sont arbitrés à partir des résultats consolidés du réseau.', page: 'Tableau de bord' },
  { title: 'Suivre et restituer', owner: 'Finances · Partenaires', detail: 'La valorisation des filières et l’affectation des recettes sont suivies, puis exportées en rapports partageables.', page: 'Rapports' },
]

const moduleGroups: { label: string; icon: LucideIcon; count: string; items: string[]; outcome: string }[] = [
  { label: 'Pilotage', icon: ChartNoAxesCombined, count: '3 espaces', items: ['Tableau de bord', 'Points de collecte', 'Territoires & zones'], outcome: 'Vision consolidée du réseau' },
  { label: 'Analyse', icon: Calculator, count: '4 espaces', items: ['Simulations & études', 'Scénarios', 'Tarification', 'Investissements'], outcome: 'Modèle économique éprouvé' },
  { label: 'Opérations', icon: Recycle, count: '2 espaces', items: ['Valorisation', 'Répartition des recettes'], outcome: 'Flux matière et financiers suivis' },
  { label: 'Ressources', icon: BookOpen, count: '3 espaces', items: ['Rapports', 'Référentiels', 'Documentation'], outcome: 'Données partagées et restituées' },
]

const features = ['Simulation en direct', 'Carte interactive', 'Comparaison de scénarios', 'Export CSV', 'USD / CDF', 'Guide intégré']

const commitments: { title: string; text: string; icon: LucideIcon }[] = [
  { title: 'Hypothèses explicites', text: 'Chaque résultat affiche les paramètres qui le produisent : adhésion, forfait, recouvrement, charges.', icon: SlidersHorizontal },
  { title: 'Calculs transparents', text: 'Les formules de rentabilité sont documentées et identiques pour tous les points.', icon: Scale },
  { title: 'Données locales', text: 'En démonstration, rien n’est envoyé à un serveur : tout reste dans votre navigateur.', icon: Lock },
  { title: 'Lecture territoriale', text: 'Les points et zones prioritaires sont visibles sur une carte de Kinshasa.', icon: Map },
  { title: 'Exports ouverts', text: 'Tableaux et indicateurs s’exportent en CSV pour vos propres analyses.', icon: Download },
  { title: 'Lisible par tous', text: 'Chaque profil dispose d’un point d’entrée adapté à sa mission.', icon: Eye },
]

export default function LandingPage() {
  const router = useRouter()
  const [activeStep, setActiveStep] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)

  const enter = (profile: Profile, page?: string) => {
    window.localStorage.setItem(PROFILE_KEY, profile.id)
    window.localStorage.setItem(START_PAGE_KEY, page ?? profile.startPage)
    router.push('/plateforme')
  }
  const analyst = profiles.find((p) => p.id === 'analyste') ?? profiles[0]

  return <div className="lp">
    <header className="lp-header">
      <div className="lp-container lp-header-inner">
        <a href="#top" className="lp-brand"><span className="brand-mark lp-brand-mark"><Recycle size={22} strokeWidth={2.4} /></span><span><strong>REGEDEK</strong><small>SmartWaste · Kinshasa</small></span></a>
        <nav className={`lp-nav ${menuOpen ? 'lp-nav-open' : ''}`} aria-label="Navigation de la page d’accueil">
          {[['#fonctionnement', 'Fonctionnement'], ['#profils', 'Profils'], ['#modules', 'Modules'], ['#engagements', 'Engagements']].map(([href, label]) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
          <button className="lp-nav-link" onClick={() => enter(analyst, 'Documentation')}>Documentation</button>
        </nav>
        <a href="#profils" className="primary-button lp-header-cta">Accéder <ArrowRight size={14} /></a>
        <button className="icon-button lp-menu-toggle" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setMenuOpen((v) => !v)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
    </header>

    <main id="top">
      <section className="lp-hero">
        <div className="lp-container lp-hero-inner">
          <div className="lp-hero-copy">
            <p className="lp-eyebrow"><span className="eyebrow-dot" /> Plateforme d’aide à la décision · Déchets urbains</p>
            <h1>La gestion des déchets de Kinshasa,<br /><span>pilotée par les données.</span></h1>
            <p className="lp-lead">Simulez la rentabilité des points de collecte, planifiez le déploiement par commune et suivez la valorisation des filières, dans un seul outil partagé par tous les acteurs.</p>
            <div className="lp-hero-actions"><a href="#profils" className="primary-button lp-button-lg">Choisir mon profil <ArrowRight size={15} /></a><a href="#fonctionnement" className="secondary-button lp-button-lg">Voir comment ça marche</a></div>
            <dl className="lp-stats">
              <div><dt>400</dt><dd>points de collecte visés</dd></div>
              <div><dt>24</dt><dd>communes étudiées</dd></div>
              <div><dt>3</dt><dd>scénarios comparés</dd></div>
            </dl>
          </div>
          <div className="lp-preview" aria-label="Aperçu d’une étude de rentabilité (exemple fictif)">
            <div className="lp-preview-top"><span className="lp-preview-ref">ÉTUDE · GOM-001</span><span className="live-badge"><span /> EN DIRECT</span></div>
            <strong className="lp-preview-title">Point de collecte Centre-ville</strong>
            <span className="lp-preview-sub"><MapPin size={13} /> La Gombe, Kinshasa · Scénario réaliste</span>
            <div className="lp-preview-grid">
              <div><span>Recettes / mois</span><strong>4 400 $</strong></div>
              <div><span>Charges / mois</span><strong>3 000 $</strong></div>
              <div className="lp-preview-good"><span>Résultat</span><strong>+1 400 $</strong></div>
              <div><span>Couverture</span><strong>146,7 %</strong></div>
            </div>
            <div className="lp-preview-bar"><span style={{ width: '82%' }} /></div>
            <div className="lp-preview-legend"><span><i className="legend-dot organic" /> Abonnements 3 600 $</span><span><i className="legend-dot plastic" /> Valorisation 800 $</span></div>
            <div className="lp-preview-foot"><Check size={14} /> Équilibre atteint · retour sur investissement en 2,7 ans</div>
          </div>
        </div>
      </section>

      <section id="fonctionnement" className="lp-section">
        <div className="lp-container">
          <div className="lp-section-head"><p className="lp-eyebrow"><span className="eyebrow-dot" /> Fonctionnement</p><h2>De la donnée terrain à la décision</h2><p>Cinq étapes, des responsabilités claires, et des résultats recalculés à chaque changement d’hypothèse.</p></div>
          <div className="lp-process">
            <ol className="lp-steps">
              {steps.map((s, i) => <li key={s.title}><button className={activeStep === i ? 'active' : ''} onClick={() => setActiveStep(i)}><span className="lp-step-num">{i + 1}</span><span><strong>{s.title}</strong><small>{s.owner}</small></span></button></li>)}
            </ol>
            <div className="lp-step-detail">
              <span className="lp-demo-tag"><Sparkles size={12} /> Démonstration interactive</span>
              <p className="lp-step-label">Étape {activeStep + 1} sur {steps.length}</p>
              <h3>{steps[activeStep].title}</h3>
              <p>{steps[activeStep].detail}</p>
              <p className="lp-step-owner">Responsable : <strong>{steps[activeStep].owner}</strong></p>
              <span className="lp-step-page">Espace concerné : {steps[activeStep].page}</span>
            </div>
          </div>
        </div>
      </section>

      <section id="profils" className="lp-section lp-section-alt">
        <div className="lp-container">
          <div className="lp-section-head"><p className="lp-eyebrow"><span className="eyebrow-dot" /> Profils</p><h2>Entrez avec un profil</h2><p>Chaque acteur arrive directement sur l’espace qui correspond à sa mission. Vous pouvez changer de profil à tout moment depuis la barre supérieure de la plateforme.</p></div>
          <p className="lp-note"><Sparkles size={14} /> Profils et données entièrement fictifs, conservés uniquement dans votre navigateur.</p>
          <div className="lp-profiles">
            {profiles.map((p) => <button key={p.id} className="lp-profile" onClick={() => enter(p)}>
              <span className="lp-profile-head"><span className="lp-avatar">{p.initials}</span><span className="lp-profile-cat">{p.category}</span></span>
              <strong className="lp-profile-name">{p.name}</strong>
              <span className="lp-profile-role">{p.role}</span>
              <span className="lp-profile-mission">{p.mission}</span>
              <span className="lp-profile-foot"><span>Démarre sur <b>{p.startPage}</b></span><span className="lp-profile-go">Entrer <ArrowRight size={13} /></span></span>
            </button>)}
          </div>
        </div>
      </section>

      <section id="modules" className="lp-section">
        <div className="lp-container">
          <div className="lp-section-head"><p className="lp-eyebrow"><span className="eyebrow-dot" /> Modules</p><h2>Un outil, tout le cycle économique</h2><p>Douze espaces de travail reliés par les mêmes hypothèses, du recensement terrain jusqu’au rapport final.</p></div>
          <div className="lp-modules">
            {moduleGroups.map((g) => <article key={g.label} className="lp-module">
              <div className="lp-module-top"><span className="panel-icon"><g.icon size={17} /></span><span className="lp-count">{g.count}</span></div>
              <h3>{g.label}</h3>
              <ul>{g.items.map((item) => <li key={item}><Check size={13} />{item}</li>)}</ul>
              <p className="lp-module-outcome"><BarChart3 size={13} /> {g.outcome}</p>
            </article>)}
          </div>
          <div className="lp-features">{features.map((f) => <span key={f}>{f}</span>)}</div>
        </div>
      </section>

      <section id="engagements" className="lp-section lp-section-alt">
        <div className="lp-container">
          <div className="lp-section-head"><p className="lp-eyebrow"><span className="eyebrow-dot" /> Engagements</p><h2>Conçu pour décider en confiance</h2><p>Des chiffres que l’on peut expliquer, vérifier et partager avec les équipes comme avec les partenaires.</p></div>
          <div className="lp-commitments">
            {commitments.map((c) => <article key={c.title}><span className="panel-icon"><c.icon size={17} /></span><h3>{c.title}</h3><p>{c.text}</p></article>)}
          </div>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-container">
          <div className="lp-cta">
            <div><h2>Prêt à simuler votre premier point de collecte ?</h2><p>Entrez comme analyste financière et lancez une étude de rentabilité en moins d’une minute.</p></div>
            <button className="lp-cta-button" onClick={() => enter(analyst)}>Commencer <ArrowRight size={15} /></button>
          </div>
        </div>
      </section>
    </main>

    <footer className="lp-footer">
      <div className="lp-container lp-footer-inner">
        <div className="lp-brand"><span className="brand-mark lp-brand-mark"><Recycle size={20} strokeWidth={2.4} /></span><span><strong>REGEDEK</strong><small>SmartWaste · Kinshasa</small></span></div>
        <p>Prototype de démonstration. Les données, profils et résultats affichés sont fictifs et doivent être validés avec les équipes REGEDEK avant tout usage opérationnel.</p>
        <div className="lp-footer-links"><a href="#profils">Profils</a><a href="#modules">Modules</a><button onClick={() => enter(analyst, 'Documentation')}><FileBarChart size={13} /> Documentation</button></div>
        <span className="lp-copy">© 2026 REGEDEK · SmartWaste</span>
      </div>
    </footer>
  </div>
}
