type Category = { slug: string; name: string; linked: number; total: number };

/** Links to each category further down, with how many of its events have a form. */
export default function EventJump({ categories }: { categories: Category[] }) {
  return (
    <nav className="event-jump" aria-label="Event categories">
      {categories.map(({ slug, name, linked, total }) => (
        <a href={`#${slug}`} key={slug}>
          <strong>{name}</strong>
          <small>{total === 0 ? "No events yet" : <><b>{linked}</b> of {total} linked</>}</small>
        </a>
      ))}
    </nav>
  );
}
