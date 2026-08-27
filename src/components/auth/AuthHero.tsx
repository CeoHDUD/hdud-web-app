type Props = {
  title?: React.ReactNode;
  text?: React.ReactNode;
};

export default function AuthHero({
  title = (
    <>
      Toda vida guarda
      <br />
      uma história que o
      <br />
      mundo ainda não ouviu.
    </>
  ),
  text = "Um ecossistema vivo onde memórias, capítulos e identidade se organizam em narrativa, legado e valor.",
}: Props) {
  return (
    <section className="hdud-auth-hero" aria-labelledby="hdud-auth-hero-title">
      <div className="hdud-auth-hero__copy">
        <h1 id="hdud-auth-hero-title" className="hdud-auth-hero__title">
          {title}
        </h1>
        <div className="hdud-auth-hero__rule" aria-hidden="true" />
        <p className="hdud-auth-hero__text">{text}</p>
      </div>
    </section>
  );
}
