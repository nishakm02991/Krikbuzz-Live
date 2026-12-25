
import {
  Trophy,
  Users,
  UserRound,
  ExternalLink,
  Globe,
  ShieldCheck,
} from "lucide-react";

import "./Rankings.css";

const rankingCategories = [
  {
    title: "Men's Team Rankings",
    description: "Test, ODI and T20I international team rankings.",
    icon: ShieldCheck,
  },
  {
    title: "Women's Team Rankings",
    description: "Women's ODI and T20I team rankings.",
    icon: ShieldCheck,
  },
  {
    title: "Men's Player Rankings",
    description: "Batting, bowling and all-rounder rankings.",
    icon: UserRound,
  },
  {
    title: "Women's Player Rankings",
    description: "Women's batting, bowling and all-rounder rankings.",
    icon: Users,
  },
];

const ICC_RANKINGS_URL =
  "https://www.icc-cricket.com/rankings";

function Rankings() {
  return (
    <main className="rankings-page">
      <section className="page-heading">
        <div className="page-heading-icon">
          <Trophy size={30} />
        </div>

        <h1>Cricket Rankings</h1>

        <p>
          Explore official international cricket team and
          player rankings.
        </p>
      </section>

      <section className="rankings-hero">
        <div className="rankings-hero-icon">
          <Globe size={32} />
        </div>

        <div>
          <span>OFFICIAL RANKINGS</span>
          <h2>ICC World Rankings</h2>
          <p>
            View the latest official rankings published by
            the International Cricket Council.
          </p>

          <a
            href={ICC_RANKINGS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rankings-external-link"
          >
            Explore ICC Rankings
            <ExternalLink size={17} />
          </a>
        </div>
      </section>

      <section className="rankings-category-section">
        <div className="rankings-section-heading">
          <Trophy size={22} />
          <h2>Ranking Categories</h2>
        </div>

        <div className="rankings-category-grid">
          {rankingCategories.map((category) => {
            const Icon = category.icon;

            return (
              <article
                className="ranking-category-card"
                key={category.title}
              >
                <div className="ranking-category-icon">
                  <Icon size={25} />
                </div>

                <h3>{category.title}</h3>

                <p>{category.description}</p>

                <a
                  href={ICC_RANKINGS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View Rankings
                  <ExternalLink size={15} />
                </a>
              </article>
            );
          })}
        </div>
      </section>

      <section className="rankings-data-note">
        <ShieldCheck size={21} />

        <div>
          <strong>Verified ranking data</strong>
          <p>
            Krikbuzz Live does not currently calculate or
            store official ICC ranking points. Rankings open
            directly from the official ICC website, so
            unverified or invented positions are not shown.
          </p>
        </div>
      </section>
    </main>
  );
}

export default Rankings;
