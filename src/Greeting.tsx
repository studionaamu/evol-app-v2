/**
 * La ligne de salutation partagée par l’espace coaché et l’espace coach.
 * Le prénom est toujours seul : « Bonjour Camille. » sur une ligne.
 */
export function GreetingLine({ name, className = '' }: { name: string; className?: string }) {
  const clean = name.trim().replace(/\.$/, '')
  const date = new Date()
    .toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
    .toUpperCase()
  return (
    <div className={'ev-greeting-block' + (className ? ` ${className}` : '')}>
      <span className="ev-greeting-date">{date}</span>
      <h1 className="ev-greeting">
        <span className="ev-greeting-hello">Bonjour</span>
        <span className="ev-greeting-name">{clean}.</span>
      </h1>
    </div>
  )
}
