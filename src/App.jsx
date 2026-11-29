import React from 'react';
import './App.css';

const projects = [
  {
    name: 'SecureVault',
    description: 'Post-quantum file encryption using hybrid cryptography.',
    status: 'Live',
    link: `${import.meta.env.BASE_URL}securevault/index.html`,
    tech: ['Python', 'ML-KEM-768', 'CustomTkinter'],
  },
];

export default function ProjectHub() {
  return (
    <div className="lab-app dark">
      <div className="site">

        {/* Header */}
        <header>
          <span className="brand">
            <span className="brand-name">
              megane-alexis <span>/ lab</span>
            </span>
          </span>

          <nav aria-label="Main navigation">
            <a href="https://meganealexis.com">
              Portfolio
            </a>

            <a href="https://github.com/megane18">
              GitHub
            </a>
          </nav>
        </header>

        {/* Main content */}
        <main id="home">
          <p className="sub">~/lab</p>

          <h1>The Lab</h1>

          <p className="intro">
            A collection of cybersecurity tools and projects
            I've been working on.
          </p>

          {/* Projects */}
          <section
            className="section"
            aria-labelledby="projects-title"
          >
            <div className="section-head">
              <h2 id="projects-title">Projects</h2>

              <span aria-label={`${projects.length} projects`}>
                {String(projects.length).padStart(2, '0')}
              </span>
            </div>

            {projects.map((project) => (
              <a
                className="project"
                key={project.name}
                href={project.link}
              >
                <div>
                  <h3>{project.name}</h3>

                  <p className="description">
                    {project.description}
                  </p>

                  <p className="tech">
                    {project.tech.join(' · ')}
                  </p>
                </div>

                <div>
                  <span className="status">
                    <span
                      className="dot"
                      aria-hidden="true"
                    />
                    {project.status}
                  </span>

                  <span
                    className="arrow"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </div>
              </a>
            ))}
          </section>
        </main>

        {/* Footer */}
        <footer>
          <span>
            © {new Date().getFullYear()} Megane Alexis
          </span>

          <a href="https://linkedin.com/in/megane-alexis">
            LinkedIn
          </a>
        </footer>

      </div>
    </div>
  );
}