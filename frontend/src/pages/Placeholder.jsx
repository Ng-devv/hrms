export default function Placeholder({ title, description }) {
  return <div className="placeholder-page"><div className="eyebrow"><span /> WORKSPACE</div><h1>{title}</h1><p>{description}</p><div className="placeholder-card"><span className="placeholder-icon">✳</span><div><strong>{title} workspace</strong><span>This page is ready for the next feature.</span></div></div></div>
}
