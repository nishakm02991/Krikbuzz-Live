
function Footer() {
  return (
    <footer className="footer">
      <p>
        © {new Date().getFullYear()} Krikbuzz Live.
        All rights reserved.
      </p>

      <p>Real-time Cricket. Live Action. Smart Insights.</p>

      <p>
        Cricket data powered by{" "}
        <a
          href="https://sportscore.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          SportScore
        </a>
      </p>
    </footer>
  );
}

export default Footer;
