import { useEffect, useState } from "react";
import { checkBackendHealth } from "./services/api";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Database,
  Code2,
  Workflow,
  Menu,
  X,
  CheckCircle2,
  Layers3,
  Globe,
  Mail,
  Monitor,
  TrendingUp,
  ShoppingCart,
} from "lucide-react";

import AdminLogin from "./Pages/AdminLogin";
import AdminDashboard from "./Pages/AdminDashboard";
import { supabase } from "./services/supabase";

import "./App.css";


const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const services = [
  {
    icon: BarChart3,
    number: "01",
    title: "MIS & Data Analytics",
    description:
      "Transform business data into meaningful reports, dashboards and actionable insights.",
    tags: ["Excel", "Google Sheets", "Power BI"],
  },
  {
    icon: Workflow,
    number: "02",
    title: "Business Automation",
    description:
      "Automate repetitive business operations, notifications and reporting workflows.",
    tags: ["Apps Script", "Automation", "AppSheet"],
  },
  {
    icon: Code2,
    number: "03",
    title: "Web Development",
    description:
      "Build modern, responsive and professional websites for growing businesses.",
    tags: ["HTML", "CSS", "JavaScript"],
  },
  {
    icon: Database,
    number: "04",
    title: "Business Management Systems",
    description:
      "Organise inventory, sales, CRM, purchase and financial operations in one place.",
    tags: ["CRM", "Inventory", "Database"],
  },
];

const projects = [
  {
    number: "01",
    category: "MIS & ANALYTICS",
    title: "Sales MIS Dashboard",
    description:
      "A business reporting solution for tracking sales performance, targets and customer insights.",
    icon: TrendingUp,
    tech: ["Google Sheets", "Excel", "Dashboard"],
  },
  {
    number: "02",
    category: "BUSINESS AUTOMATION",
    title: "Inventory Management System",
    description:
      "A structured stock management solution with purchase, inward, outward and low-stock alerts.",
    icon: ShoppingCart,
    tech: ["Google Sheets", "Apps Script", "Automation"],
  },
  {
    number: "03",
    category: "WEB DEVELOPMENT",
    title: "Business Website",
    description:
      "A modern, responsive website experience designed to build a professional digital presence.",
    icon: Monitor,
    tech: ["React", "JavaScript", "CSS"],
  },
];

const skills = [
  "HTML5",
  "CSS3",
  "JavaScript",
  "React",
  "Excel",
  "Google Sheets",
  "Apps Script",
  "Power BI",
  "Git",
  "GitHub",
  "Node.js",
  "SQL",
];

function App() {

  const [session, setSession] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [formData, setFormData] = useState({
  full_name: "",
  email: "",
  company_name: "",
  phone: "",
  service: "",
  project_details: "",
  budget: "",
});

  const [menuOpen, setMenuOpen] = useState(false);

  const [backendStatus, setBackendStatus] = useState("Checking...");




  const [submitting, setSubmitting] = useState(false);

  const [formMessage, setFormMessage] = useState({
    type: "",
    text: "",
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSubmitting(true);

    setFormMessage({
      type: "",
      text: "",
    });

    try {
      const response = await fetch(
        `${API_URL}/api/enquiries`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to submit enquiry."
        );
      }

      setFormMessage({
        type: "success",
        text: "Thank you! Your enquiry has been submitted successfully.",
      });



    } catch (error) {
      setFormMessage({
        type: "error",
        text: error.message || "Something went wrong. Please try again.",
      });

    } finally {
      setSubmitting(false);
    }
  };


useEffect(() => {
  let active = true;

  checkBackendHealth()
    .then((data) => {
      if (active) {
        setBackendStatus(data?.success ? "Connected" : "Disconnected");
      }
    })
    .catch((error) => {
      console.error("Backend health check failed:", error);
      if (active) {
        setBackendStatus("Disconnected");
      }
    });

  return () => {
    active = false;
  };
}, []);


useEffect(() => {
  let mounted = true;

  const loadSession = async () => {
    const { data, error } = await supabase.auth.getSession();

    if (mounted) {
      if (error) {
        console.error("Session error:", error);
      }

      setSession(data.session);
      setAuthChecking(false);
    }
  };

  loadSession();

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, newSession) => {
    if (mounted) {
      setSession(newSession);
      setAuthChecking(false);
    }
  });

  return () => {
    mounted = false;
    subscription.unsubscribe();
  };
}, []);

 const closeMenu = () => setMenuOpen(false);

 const isAdminPath =
  window.location.pathname.replace(/\/$/, "") === "/admin";

if (isAdminPath) {
  if (authChecking) {
    return (
      <div className="admin-login-container">
        Checking session...
      </div>
    );
  }

  if (!session) {
    return <AdminLogin onLogin={setSession} />;
  }

return (
  <AdminDashboard
    session={session}
    onLogout={async () => {
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error("Logout error:", error);
      }
    }}
  />
);
}

return (
  <div className="website">

      {/* NAVIGATION */}
      <header className="navbar">
        <a href="#home" className="brand" onClick={closeMenu}>
          <span className="brand-icon">AD</span>
          <span className="brand-name">
            AD MIS <span>SOLUTIONS</span>
          </span>
        </a>

        <button
          className="mobile-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <a href="#home" onClick={closeMenu}>Home</a>
          <a href="#about" onClick={closeMenu}>About</a>
          <a href="#services" onClick={closeMenu}>Services</a>
          <a href="#portfolio" onClick={closeMenu}>Portfolio</a>
          <a href="#skills" onClick={closeMenu}>Skills</a>
          <a href="#contact" className="nav-contact" onClick={closeMenu}>
            Let's Talk <ArrowUpRight size={16} />
          </a>
        </nav>
      </header>

      <main>
        {/* HERO */}
        <section className="hero section-container" id="home">
          <div className="hero-content">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="availability">
                <span className="status-dot" />
                BUSINESS AUTOMATION & TECHNOLOGY
              </div>

              <h1>
                We Build Smart
                <br />
                <span>Business Solutions.</span>
              </h1>

              <p className="hero-description">
                Helping businesses simplify operations, automate workflows
                and grow through data-driven insights and modern technology.
              </p>

              <div className="hero-actions">
                <a href="#portfolio" className="button-primary">
                  Explore Our Work <ArrowRight size={18} />
                </a>
                <a href="#contact" className="button-secondary">
                  Let's Discuss <ArrowUpRight size={18} />
                </a>
              </div>

              <div className="hero-trust">
                <span><CheckCircle2 size={15} /> Business-focused solutions</span>
                <span><CheckCircle2 size={15} /> India & Global Clients</span>
              </div>
            </motion.div>
          </div>

          <motion.div
            className="hero-visual"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          >
            <div className="visual-glow" />
            <div className="dashboard-card">
              <div className="dashboard-top">
                <div>
                  <span className="mini-label">BUSINESS OVERVIEW</span>
                  <h3>Smart Analytics</h3>
                </div>
                <span className="live-tag">LIVE DEMO</span>
              </div>

              <div className="dashboard-kpis">
                <div className="kpi">
                  <span>Total Revenue</span>
                  <strong>₹8.45L</strong>
                  <small>Sample data</small>
                </div>
                <div className="kpi">
                  <span>Orders</span>
                  <strong>1,284</strong>
                  <small>Sample data</small>
                </div>
              </div>

              <div className="chart-heading">
                <span>Performance Overview</span>
                <span>Demo visualization</span>
              </div>

              <div className="chart-bars">
                {[38, 55, 43, 72, 59, 88, 68, 96, 76, 85, 65, 100].map(
                  (height, index) => (
                    <div
                      className="chart-bar"
                      key={index}
                      style={{ height: `${height}%` }}
                    />
                  )
                )}
              </div>

              <div className="dashboard-bottom">
                <span><span className="status-dot" /> Business Intelligence</span>
                <span>AD MIS SOLUTIONS</span>
              </div>
            </div>

            <div className="floating-card float-one">
              <Workflow size={19} />
              <span>Smart Automation</span>
            </div>
            <div className="floating-card float-two">
              <BarChart3 size={19} />
              <span>Data Analytics</span>
            </div>
          </motion.div>
        </section>

        {/* TECHNOLOGY STRIP */}
        <section className="technology-strip">
          <div className="section-container tech-inner">
            <span>POWERED BY TECHNOLOGY</span>
            <div>EXCEL</div>
            <div>GOOGLE SHEETS</div>
            <div>JAVASCRIPT</div>
            <div>REACT</div>
            <div>POWER BI</div>
          </div>
        </section>

        {/* ABOUT */}
        <section className="section-container about section-padding" id="about">
          <div className="section-heading">
            <span className="eyebrow">WHO WE ARE</span>
            <h2>
              Technology that works
              <br />
              for your <span>business.</span>
            </h2>
          </div>

          <div className="about-content">
            <p>
              AD MIS Solutions is a business technology initiative focused
              on simplifying operations through intelligent reporting,
              automation and modern web development.
            </p>
            <p>
              We believe technology should not make business complicated.
              Our goal is to create practical, affordable and scalable
              solutions that help businesses work smarter.
            </p>
            <a href="#services" className="text-link">
              Discover our capabilities <ArrowRight size={17} />
            </a>
          </div>
        </section>

        {/* SERVICES */}
        <section className="services-section section-padding" id="services">
          <div className="section-container">
            <div className="section-heading section-heading-row">
              <div>
                <span className="eyebrow">WHAT WE DO</span>
                <h2>
                  Our <span>Services.</span>
                </h2>
              </div>
              <p>
                Practical digital solutions designed to improve your
                business efficiency and growth.
              </p>
            </div>

            <div className="services-grid">
              {services.map((service, index) => {
                const Icon = service.icon;
                return (
                  <motion.article
                    className="service-card"
                    key={service.number}
                    initial={{ opacity: 0, y: 25 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <div className="card-top">
                      <div className="service-icon"><Icon size={25} /></div>
                      <span>{service.number}</span>
                    </div>
                    <h3>{service.title}</h3>
                    <p>{service.description}</p>
                    <div className="tag-list">
                      {service.tags.map((tag) => <span key={tag}>{tag}</span>)}
                    </div>
                    <a href="#contact" className="card-link">
                      Discuss your project <ArrowUpRight size={17} />
                    </a>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </section>

        {/* PORTFOLIO */}
        <section className="section-container portfolio section-padding" id="portfolio">
          <div className="section-heading section-heading-row">
            <div>
              <span className="eyebrow">OUR WORK</span>
              <h2>
                Featured <span>Projects.</span>
              </h2>
            </div>
            <p>
              Practical solutions that demonstrate our approach to
              business problems and technology.
            </p>
          </div>

          <div className="projects-grid">
            {projects.map((project, index) => {
              const Icon = project.icon;
              return (
                <motion.article
                  className="project-card"
                  key={project.number}
                  initial={{ opacity: 0, y: 25 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.12 }}
                >
                  <div className="project-preview">
                    <div className="preview-window">
                      <div className="preview-dots"><i /><i /><i /></div>
                      <div className="preview-content">
                        <Icon size={45} />
                        <span>{project.category}</span>
                        <strong>{project.title}</strong>
                        <div className="preview-lines"><i /><i /><i /></div>
                      </div>
                    </div>
                    <span className="project-number">{project.number}</span>
                  </div>
                  <div className="project-info">
                    <span className="eyebrow">{project.category}</span>
                    <h3>{project.title}</h3>
                    <p>{project.description}</p>
                    <div className="tag-list">
                      {project.tech.map((tag) => <span key={tag}>{tag}</span>)}
                    </div>
                    <a href="#contact" className="card-link">
                      Request a similar solution <ArrowUpRight size={17} />
                    </a>
                  </div>
                </motion.article>
              );
            })}
          </div>
          <p className="portfolio-note">
            Portfolio previews currently contain illustrative demo content.
            Detailed live demonstrations will be added as projects are completed.
          </p>
        </section>

        {/* WHY US */}
        <section className="why-section section-padding">
          <div className="section-container why-grid">
            <div>
              <span className="eyebrow">WHY AD MIS SOLUTIONS</span>
              <h2>
                We focus on
                <br />
                <span>business outcomes.</span>
              </h2>
              <p>
                We combine business understanding with technical skills
                to create solutions that are useful, maintainable and
                easy to work with.
              </p>
            </div>
            <div className="benefits">
              {[
                ["Business-first thinking", "We understand the workflow before developing a solution."],
                ["Practical automation", "Reduce repetitive manual work through structured systems."],
                ["Clear communication", "Transparent project scope, progress and delivery."],
                ["Scalable approach", "Build a foundation that can grow with your business."],
              ].map(([title, description]) => (
                <div className="benefit" key={title}>
                  <CheckCircle2 size={21} />
                  <div><h3>{title}</h3><p>{description}</p></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SKILLS */}
        <section className="section-container skills-section section-padding" id="skills">
          <div className="section-heading">
            <span className="eyebrow">OUR TOOLKIT</span>
            <h2>
              Skills & <span>Technologies.</span>
            </h2>
            <p>Technologies and tools used across our solutions.</p>
          </div>
          <div className="skills-grid">
            {skills.map((skill) => (
              <div className="skill-chip" key={skill}>
                <Layers3 size={17} />
                {skill}
              </div>
            ))}
          </div>
          <p className="portfolio-note">
            Our capabilities and tools evolve with project requirements.
            Technology availability is confirmed for each project.
          </p>
        </section>


{/* CONTACT CTA */}
<section className="contact-section section-padding" id="contact">
  <div className="section-container contact-box">

    <span className="eyebrow">LET'S WORK TOGETHER</span>

    <h2>
      Have a business idea?
      <br />
      Let's <span>build it.</span>
    </h2>

    <p>
      Tell us about your business challenge or project idea.
      Let's explore how technology can help.
    </p>

    <form className="enquiry-form" onSubmit={handleSubmit}>

      <div className="form-group">
        <label>Full Name *</label>
        <input
          type="text"
          name="full_name"
          placeholder="Enter your full name"
          value={formData.full_name}
          onChange={handleInputChange}
          required
        />
      </div>

      <div className="form-group">
        <label>Email Address *</label>
        <input
          type="email"
          name="email"
          placeholder="Enter your email"
          value={formData.email}
          onChange={handleInputChange}
          required
        />
      </div>

      <div className="form-group">
        <label>Company Name</label>
        <input
          type="text"
          name="company_name"
          placeholder="Enter company name"
          value={formData.company_name}
          onChange={handleInputChange}
        />
      </div>

      <div className="form-group">
        <label>Phone Number</label>
        <input
          type="tel"
          name="phone"
          placeholder="Enter phone number"
          value={formData.phone}
          onChange={handleInputChange}
        />
      </div>

{/* Service Required */}
<div className="form-group">
  <label>Service Required *</label>

  <select
    name="service"
    value={formData.service}
    onChange={handleInputChange}
    required
  >
    <option value="">Select a service</option>
    <option value="Google Sheets Automation">
      Google Sheets Automation
    </option>
    <option value="Excel MIS Reporting">
      Excel MIS Reporting
    </option>
    <option value="Power BI Dashboard">
      Power BI Dashboard
    </option>
    <option value="Web Development">
      Web Development
    </option>
    <option value="CRM & Business Automation">
      CRM & Business Automation
    </option>
    <option value="Inventory Management System">
      Inventory Management System
    </option>
    <option value="Other">
      Other
    </option>
  </select>
</div>

{/* Estimated Budget */}
<div className="form-group">
  <label>Estimated Budget</label>

  <select
    name="budget"
    value={formData.budget}
    onChange={handleInputChange}
  >
    <option value="">Select your budget</option>
    <option value="Under ₹5,000">Under ₹5,000</option>
    <option value="₹5,000 - ₹15,000">
      ₹5,000 - ₹15,000
    </option>
    <option value="₹15,000 - ₹50,000">
      ₹15,000 - ₹50,000
    </option>
    <option value="₹50,000+">₹50,000+</option>
    <option value="International / Custom">
      International / Custom
    </option>
    <option value="Not decided">Not decided</option>
  </select>
</div>

{/* Project Details */}
<div className="form-group project-details-group">
  <label>Project Details *</label>

  <textarea
    name="project_details"
    placeholder="Tell us about your project requirements..."
    value={formData.project_details}
    onChange={handleInputChange}
    rows={5}
    maxLength={5000}
    required
  />
</div>


      <button
        type="submit"
        className="button-primary"
        disabled={submitting}
      >
        {submitting ? "Submitting..." : "Submit Enquiry"}
        <ArrowUpRight size={18} />
      </button>

      {formMessage.text && (
        <p className={`form-message ${formMessage.type}`}>
          {formMessage.text}
        </p>
      )}

    </form>

    <div className="contact-details">
      <span><Mail size={17} /> Email enquiry</span>
      <span><Globe size={17} /> India & Worldwide</span>
    </div>

    <div style={{ padding: "15px", textAlign: "center" }}>
      Backend Status: {backendStatus}
    </div>

  </div>
</section>

      </main>

      {/* FOOTER */}
      <footer className="footer">
        <div className="section-container footer-inner">
          <a href="#home" className="brand">
            <span className="brand-icon">AD</span>
            <span className="brand-name">
              AD MIS <span>SOLUTIONS</span>
            </span>
          </a>
          <p>Smart Reporting. Better Business.</p>
          <span>© {new Date().getFullYear()} AD MIS Solutions. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
