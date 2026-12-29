
import React from "react";

const PrivacyPolicy = () => {
  const sectionStyle = {
    marginBottom: "28px",
    lineHeight: 1.8,
    color: "#c4d2e5",
  };

  const headingStyle = {
    color: "#29c5ff",
    fontSize: "20px",
    marginBottom: "12px",
  };

  const linkStyle = {
    color: "#29c5ff",
    textDecoration: "underline",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#070d1b",
        color: "#e6edf7",
        padding: "40px 18px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <main
        style={{
          maxWidth: "900px",
          margin: "0 auto",
          background: "#101d32",
          border: "1px solid #1d385d",
          borderRadius: "14px",
          padding: "32px",
          boxSizing: "border-box",
        }}
      >
        <header style={{ marginBottom: "35px" }}>
          <p
            style={{
              color: "#29c5ff",
              fontWeight: "bold",
              letterSpacing: "2px",
            }}
          >
            KRIKBUZZ LIVE
          </p>

          <h1
            style={{
              fontSize: "36px",
              color: "#ffffff",
              margin: "12px 0",
            }}
          >
            Privacy Policy
          </h1>

          <p style={{ color: "#8fa4bf" }}>
            Effective Date: December 29, 2026
          </p>

          <p>
            This Privacy Policy explains how Krikbuzz Live collects,
            uses, stores, and protects information when you access
            or use our website and services.
          </p>
        </header>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>1. About Krikbuzz Live</h2>
          <p>
            Krikbuzz Live is an independent cricket information
            platform designed to help cricket fans follow matches,
            live scores, schedules, teams, players, rankings,
            commentary, and match-related video content.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>2. Information We Collect</h2>
          <p>
            Depending on the features you use, we may process:
          </p>
          <ul>
            <li>
              Account information such as name and email address
              when you register or sign in.
            </li>
            <li>
              Authentication information needed to maintain
              secure user sessions.
            </li>
            <li>
              Profile details and preferences you choose to provide.
            </li>
            <li>
              Information you submit through AI assistant and
              community features.
            </li>
            <li>
              Technical information such as browser, device,
              connection, and server request information for
              security and troubleshooting.
            </li>
          </ul>
          <p>
            We do not ask users to provide their YouTube account
            passwords.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>3. YouTube API Services</h2>
          <p>
            Krikbuzz Live uses YouTube API Services to discover
            publicly available cricket-related video information,
            including video titles, links, thumbnails, channel
            information, and other available metadata.
          </p>
          <p>
            Where an eligible video can be embedded, users may
            watch it using the YouTube player. Video availability
            and playback are controlled by YouTube and the
            relevant content owner.
          </p>
          <p>
            We do not download or re-upload YouTube videos and
            do not claim ownership of third-party content.
          </p>
          <p>
            Our use of information received through YouTube API
            Services is subject to the applicable YouTube terms
            and developer policies.
          </p>
          <ul>
            <li>
              <a
                href="https://www.youtube.com/t/terms"
                target="_blank"
                rel="noopener noreferrer"
                style={linkStyle}
              >
                YouTube Terms of Service
              </a>
            </li>
            <li>
              <a
                href="https://developers.google.com/youtube/terms/developer-policies"
                target="_blank"
                rel="noopener noreferrer"
                style={linkStyle}
              >
                YouTube API Services Developer Policies
              </a>
            </li>
          </ul>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>4. How We Use Information</h2>
          <p>Information may be used to:</p>
          <ul>
            <li>Create and manage user accounts.</li>
            <li>Authenticate users and maintain sessions.</li>
            <li>Provide cricket scores and match information.</li>
            <li>Discover and display relevant cricket video information.</li>
            <li>Respond to user requests.</li>
            <li>Provide AI-assisted features when requested.</li>
            <li>Maintain platform security and reliability.</li>
          </ul>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>5. Storage and Data Retention</h2>
          <p>
            Application information may be stored using our database
            and hosting infrastructure. We retain information only
            for as long as reasonably necessary for service operation,
            security, and applicable legal requirements.
          </p>
          <p>
            YouTube API data is handled according to applicable
            YouTube API Services policies, including relevant
            data retention and deletion requirements.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>6. Third-Party Services</h2>
          <p>
            Depending on the features used, our platform may rely
            on third-party services, including:
          </p>
          <ul>
            <li>Google services for Google sign-in and YouTube API Services.</li>
            <li>MongoDB Atlas for database hosting.</li>
            <li>Render for backend hosting.</li>
            <li>Vercel for frontend hosting.</li>
            <li>Google AI services for AI-assisted features.</li>
            <li>External cricket data providers for match information.</li>
          </ul>
          <p>
            These providers may process information as necessary
            to provide their services under their applicable
            policies and terms.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>7. Sharing of Information</h2>
          <p>
            We do not sell users' personal information. Information
            may be processed by service providers to operate the
            platform or disclosed where required by law or necessary
            to protect platform security and users.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>8. Security</h2>
          <p>
            We use reasonable technical and organizational measures
            intended to protect information against unauthorized
            access, misuse, loss, or alteration. However, no
            internet-based service can guarantee absolute security.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>9. Your Choices and Data Deletion</h2>
          <p>
            You may request access to, correction of, or deletion
            of personal information associated with your Krikbuzz
            Live account by contacting us using the email address
            provided below.
          </p>
          <p>
            We may request identity verification before processing
            a request. Valid requests will be reviewed and handled
            in accordance with applicable requirements.
          </p>
          <p>
            Deleting information held by Krikbuzz Live does not
            automatically delete information held by Google,
            YouTube, or other third-party services.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>10. Google Privacy Policy</h2>
          <p>
            For information about how Google processes information,
            please read the{" "}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              style={linkStyle}
            >
              Google Privacy Policy
            </a>.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>11. Children's Privacy</h2>
          <p>
            Krikbuzz Live does not knowingly seek to collect
            children's personal information in violation of
            applicable laws. If you believe such information
            has been provided, please contact us for review.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>12. Changes to This Policy</h2>
          <p>
            We may update this Privacy Policy when our services
            or practices change. Updated versions will be
            published on this page with a revised effective date.
          </p>
        </section>

        <section style={sectionStyle}>
          <h2 style={headingStyle}>13. Contact and Privacy Requests</h2>
          <p>
            For privacy questions, account-related requests,
            or data deletion requests, contact:
          </p>

          <p>
            <strong style={{ color: "#ffffff" }}>
              Krikbuzz Live
            </strong>
            <br />
            Email:{" "}
            <a
              href="mailto:nisha.km02991@gmail.com"
              style={linkStyle}
            >
              <strong>nisha.km02991@gmail.com</strong>
            </a>
          </p>
        </section>

        <hr
          style={{
            borderColor: "#1d385d",
            margin: "30px 0",
          }}
        />

        <footer
          style={{
            textAlign: "center",
            color: "#8fa4bf",
            fontSize: "13px",
          }}
        >
          © 2026 Krikbuzz Live. All rights reserved.
        </footer>
      </main>
    </div>
  );
};

export default PrivacyPolicy;
