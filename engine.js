/* Internship Kit engine: pure functions, no network, runs in browser and Node. */
(function (root) {
  // Every skill the matcher knows, with the spellings people actually write in a CV.
  // A skill is only counted when one of its spellings appears, so nothing is invented.
  const SKILLS = {
    "Python": ["python"], "Java": ["java"], "JavaScript": ["javascript", "js", "ecmascript"],
    "TypeScript": ["typescript"], "React": ["react", "react.js", "reactjs"], "Node.js": ["node.js", "nodejs", "node"],
    "Express": ["express", "express.js"], "SQL": ["sql"], "SQLite": ["sqlite"], "PostgreSQL": ["postgresql", "postgres"],
    "MySQL": ["mysql"], "MongoDB": ["mongodb"], "C++": ["c++"], "C": ["c"], "C#": ["c#"], "HTML": ["html", "html5"],
    "CSS": ["css", "css3"], "Git": ["git"], "GitHub": ["github"], "Docker": ["docker"], "Linux": ["linux", "unix"],
    "Kubernetes": ["kubernetes", "k8s"], "AWS": ["aws"], "Azure": ["azure"], "Machine Learning": ["machine learning", "ml"],
    "Deep Learning": ["deep learning", "neural network", "neural networks"], "CNN": ["cnn", "convolutional"],
    "TensorFlow": ["tensorflow"], "PyTorch": ["pytorch"], "NLP": ["nlp", "natural language processing"],
    "Computer Vision": ["computer vision", "image processing"], "Data Analysis": ["data analysis", "data analytics", "data science"],
    "Pandas": ["pandas"], "NumPy": ["numpy"], "Flask": ["flask"], "Django": ["django"], "REST APIs": ["rest api", "rest apis", "restful", "api", "apis"],
    "Networking": ["networking", "tcp/ip", "network"], "Cybersecurity": ["cybersecurity", "cyber security", "security", "honeypot", "penetration testing"],
    "Compilers": ["compiler", "compilers"], "Algorithms": ["algorithms", "algorithm"], "Data Structures": ["data structures"],
    "Embedded": ["embedded", "microcontroller", "arduino"], "IoT": ["iot", "internet of things"], "Testing": ["testing", "unit tests", "unit testing", "test automation", "qa"],
    "Agile": ["agile", "scrum"], "DevOps": ["devops", "ci/cd", "continuous integration"], "PHP": ["php"], "Laravel": ["laravel"],
    "Android": ["android"], "Flutter": ["flutter"], "Kotlin": ["kotlin"], "Swift": ["swift"], "UI/UX": ["ui/ux", "ux", "figma", "user interface"],
    "Parallel Computing": ["parallel computing", "hpc", "high performance computing", "cuda", "mpi"], "Rust": ["rust"], "Go": ["golang"],
    "Bash": ["bash", "shell scripting"], "Databases": ["database", "databases"], "Web Development": ["web development", "web developer", "full-stack", "full stack", "frontend", "front-end", "backend", "back-end"],
    "Research": ["research", "scientific"], "Open Source": ["open source", "open-source"], "Distributed Systems": ["distributed systems", "distributed"],
    "Cloud": ["cloud"], "Data Engineering": ["data engineering", "etl", "data pipelines", "data pipeline"], "Statistics": ["statistics", "statistical"],
    "Communication": ["communication", "teamwork", "team player", "presentation"], "Problem Solving": ["problem solving", "problem-solving"]
  };
  // One flat list of [skill, spelling] pairs, so matching is a single pass instead of a
  // loop over every skill for every word.
  const ALIAS = [];
  Object.keys(SKILLS).forEach(function (name) {
    SKILLS[name].forEach(function (a) { ALIAS.push([name, a]); });
  });
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&"); }
  const ALIAS_RE = ALIAS.map(function (p) {
    return [p[0], new RegExp("(^|[^A-Za-z0-9+#])" + esc(p[1]) + "(?![A-Za-z0-9+#])", "i")];
  });
  function extractSkills(text) {
    const found = [];
    ALIAS_RE.forEach(function (p) { if (p[1].test(text) && found.indexOf(p[0]) < 0) found.push(p[0]); });
    return found;
  }

  const HEADS = [
    ["summary", /^(summary|profile|objective|about( me)?)\b/i],
    ["education", /^(education|academic)/i],
    ["experience", /^(professional experience|experience|work experience|internships?|training)\b/i],
    ["projects", /^(projects?|selected projects|personal projects)\b/i],
    ["skills", /^(technical skills|skills|core skills)\b/i],
    ["certificates", /^(certificates?|certifications?|courses)\b/i]
  ];
  function isBullet(l) { return /^\s*([-*\u2022\u25AA]|\d+[.)])\s+/.test(l); }
  function stripBullet(l) { return l.replace(/^\s*([-*\u2022\u25AA]|\d+[.)])\s+/, "").trim(); }

  function parseCV(text) {
    const lines = String(text || "").split(/\r?\n/).map(function (l) { return l.replace(/\s+$/, ""); });
    const nonEmpty = lines.filter(function (l) { return l.trim(); });
    const email = (text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/) || [""])[0];
    const phone = (text.match(/\+?\d[\d\s().-]{8,}\d/) || [""])[0].trim();
    const github = (text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_-]+/i) || [""])[0];
    const linkedin = (text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i) || [""])[0];
    let name = "";
    for (let i = 0; i < nonEmpty.length && i < 4; i++) {
      const l = nonEmpty[i].trim();
      if (!/@|https?:|\d{5,}/.test(l) && l.length < 60 && !HEADS.some(function (h) { return h[1].test(l); })) { name = l; break; }
    }
    const sections = { summary: [], education: [], experience: [], projects: [], skills: [], certificates: [], other: [] };
    let cur = "other";
    nonEmpty.forEach(function (raw) {
      const l = raw.trim().replace(/[:\-_=]+$/, "").trim();
      const head = HEADS.find(function (h) { return h[1].test(l) && l.split(/\s+/).length <= 4; });
      if (head) { cur = head[0]; return; }
      if (raw.trim() === name) return;
      sections[cur].push(raw.trim());
    });
    function groupItems(arr) {
      const items = [];
      arr.forEach(function (l) {
        if (isBullet(l) && items.length) items[items.length - 1].bullets.push(stripBullet(l));
        else if (isBullet(l)) items.push({ title: stripBullet(l), bullets: [] });
        else items.push({ title: l, bullets: [] });
      });
      return items;
    }
    const prof = {
      name: name, email: email, phone: phone, github: github, linkedin: linkedin,
      summary: sections.summary.join(" "), education: sections.education,
      experience: groupItems(sections.experience), projects: groupItems(sections.projects),
      certificates: sections.certificates.map(stripBullet), skillsText: sections.skills.join(", "), raw: text
    };
    // skills: from skills section plus anywhere in the CV
    const fromSection = extractSkills(prof.skillsText);
    const all = extractSkills(text);
    prof.skills = fromSection.concat(all.filter(function (s) { return fromSection.indexOf(s) < 0; }));
    return prof;
  }

  function parsePostings(text) {
    return String(text || "").split(/^\s*-{3,}\s*$/m).map(function (b) { return b.trim(); }).filter(Boolean).map(function (b) {
      const lines = b.split(/\r?\n/);
      const first = lines[0].trim();
      const url = (b.match(/https?:\/\/\S+/) || [""])[0];
      let title = first, company = "";
      const m = first.match(/^(.+?)\s+(?:@|at|\||-)\s+(.+)$/);
      if (m) { title = m[1].trim(); company = m[2].trim(); }
      const description = lines.slice(1).join("\n").trim() || (url ? "" : first);
      return { id: "p" + Math.abs(hash(b)), title: title.replace(/https?:\/\/\S+/, "").trim() || "Internship", company: company, url: url, description: description, custom: true };
    });
  }
  function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) { h = (h << 5) - h + s.charCodeAt(i); h |= 0; } return h; }

  function tokens(t) {
    return (String(t).toLowerCase().match(/[a-z][a-z+#.]{2,}/g) || []).filter(function (w) { return STOP.indexOf(w) < 0; });
  }
  const STOP = ["the", "and", "for", "with", "you", "your", "are", "will", "our", "this", "that", "from", "have", "has", "work", "working", "team", "student", "students", "programme", "program", "internship", "ability", "strong", "experience", "skills"];

  function score(profile, posting) {
    const text = posting.title + " " + (posting.keywords || "") + " " + (posting.description || "");
    const need = extractSkills(text);
    const have = profile.skills;
    const matched = need.filter(function (s) { return have.indexOf(s) >= 0; });
    const missing = need.filter(function (s) { return have.indexOf(s) < 0; });
    let pct;
    if (need.length >= 3) pct = Math.round((matched.length / need.length) * 100);
    else {
      // Few recognised skills: fall back to word overlap with the CV
      const pt = tokens(text), ct = tokens(profile.raw);
      const set = {}; ct.forEach(function (w) { set[w] = 1; });
      const uniq = pt.filter(function (w, i) { return pt.indexOf(w) === i; });
      const hit = uniq.filter(function (w) { return set[w]; }).length;
      pct = uniq.length ? Math.min(100, Math.round(((hit / uniq.length) * 100 + (matched.length ? matched.length * 15 : 0)))) : 0;
    }
    return { pct: pct, matched: matched, missing: missing, needed: need, lowSignal: need.length < 3 };
  }

  const GENERIC = ["Research", "Algorithms", "Communication", "Problem Solving", "Agile", "Statistics", "Cloud", "Databases", "Open Source"];
  function specific(list) { return list.filter(function (x) { return GENERIC.indexOf(x) < 0; }); }
  function shortOrg(c, org) { return org || String(c || "").split(/\s*[,(]\s*/)[0].trim(); }
  function roleOf(p) { const o = shortOrg(p.company, p.org); return p.title + (o && p.title.toLowerCase().indexOf(o.toLowerCase().replace(/^the /, "")) < 0 ? " at " + o : ""); }
  function heading(p) {
    const o = shortOrg(p.company, p.org).toLowerCase().replace(/^the /, "");
    const dup = !p.company || (o && p.title.toLowerCase().indexOf(o) >= 0);
    return { title: p.title, sub: dup ? "" : p.company };
  }
  function lowerFirst(t) { return /^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t; }
  function itemSkills(it) { return extractSkills(it.title + " " + it.bullets.join(" ")); }
  function rankItems(items, wanted) {
    return items.map(function (it, i) {
      const s = itemSkills(it).filter(function (x) { return wanted.indexOf(x) >= 0; }).length;
      return { it: it, s: s, i: i };
    }).sort(function (a, b) { return b.s - a.s || a.i - b.i; }).map(function (x) { return x.it; });
  }

  function escHtml(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function tailoredCV(profile, posting, sc, opts) {
    opts = opts || {};
    const wanted = sc.needed;
    const skillsOrdered = sc.matched.concat(profile.skills.filter(function (s) { return sc.matched.indexOf(s) < 0; })).slice(0, 18);
    const projects = rankItems(profile.projects, wanted).slice(0, opts.maxProjects || 4);
    const exp = rankItems(profile.experience, wanted).slice(0, 3);
    const lead = sc.matched.slice(0, 4).join(", ");
    const summary = "Final-year computer science student applying for the " + roleOf(posting) +
      (lead ? ", with skills in " + lead + "." : ".");
    const contact = [profile.email, profile.phone, profile.github, profile.linkedin].filter(Boolean).map(escHtml).join(" &middot; ");
    function block(items) {
      return items.map(function (it) {
        return '<div class="it"><b>' + escHtml(it.title) + "</b>" +
          (it.bullets.length ? "<ul>" + it.bullets.slice(0, 3).map(function (b) { return "<li>" + escHtml(b) + "</li>"; }).join("") + "</ul>" : "") + "</div>";
      }).join("");
    }
    return '<div class="cv-page"><h1>' + escHtml(profile.name || "Your Name") + "</h1><div class=\"contact\">" + contact + "</div>" +
      "<h2>Summary</h2><p>" + escHtml(summary) + "</p>" +
      "<h2>Skills</h2><p>" + skillsOrdered.map(function (s) { return sc.matched.indexOf(s) >= 0 ? "<b>" + escHtml(s) + "</b>" : escHtml(s); }).join(" &middot; ") + "</p>" +
      (projects.length ? "<h2>Projects</h2>" + block(projects) : "") +
      (exp.length ? "<h2>Experience</h2>" + block(exp) : "") +
      (profile.education.length ? "<h2>Education</h2>" + profile.education.slice(0, 4).map(function (l) { return "<p>" + escHtml(stripBullet(l)) + "</p>"; }).join("") : "") +
      (profile.certificates.length ? "<h2>Certificates</h2><p>" + profile.certificates.slice(0, 5).map(escHtml).join(" &middot; ") + "</p>" : "") + "</div>";
  }

  function coverLetter(profile, posting, sc, opts) {
    opts = opts || {};
    const org = shortOrg(posting.company, posting.org);
    const projects = rankItems(profile.projects, sc.needed).slice(0, 2);
    const skills = specific(sc.matched).slice(0, 5);
    const missing = specific(sc.missing).slice(0, 3);
    const role = roleOf(posting);
    const p = [];
    p.push(org ? "Dear " + org.replace(/^the /, "") + " Recruitment Team," : "Dear Hiring Team,");
    p.push("I am a final-year computer science student, and I am writing to apply for the " + role + ". " +
      (skills.length ? "The part of my background that fits this role best is " + listJoin(skills) + "." : "I would like to learn from your team and contribute where I can."));
    if (projects.length) {
      const lines = projects.map(function (pr) {
        return pr.title + (pr.bullets[0] ? ": " + lowerFirst(pr.bullets[0]).replace(/[.]+$/, "") : "");
      });
      p.push((skills.length ? "Two projects show this in practice. " : "Two projects show how I build and finish working software. ") +
        lines.map(function (l, i) { return (i ? "Another is " : "One is ") + l + "."; }).join(" "));
    }
    if (missing.length) p.push("I have not yet worked deeply with " + listJoin(missing) + ". I learn new tools quickly by building small projects with them, and I would be glad to do that here.");
    p.push("I am available " + (opts.availability || "[add your dates]") + (profile.github ? ", and my code is on GitHub (" + profile.github + ")" : "") + ". I would welcome the chance to talk about how I can help.");
    p.push("Thank you for your time and consideration.");
    p.push("Kind regards,\n" + (profile.name || "[Your name]"));
    return p.join("\n\n");
  }
  function listJoin(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }

  function answerSheet(profile, posting, sc, opts) {
    opts = opts || {};
    const TODO = "[fill in]";
    const edu = profile.education.map(stripBullet).join(" | ");
    const best = rankItems(profile.projects, sc.needed)[0];
    return [
      ["Full name", profile.name || TODO], ["Email", profile.email || TODO], ["Phone", profile.phone || TODO],
      ["GitHub", profile.github || TODO], ["LinkedIn", profile.linkedin || TODO],
      ["Education", edu || TODO], ["Availability", opts.availability || TODO],
      ["Country of residence", opts.country || TODO], ["Visa / work permit", TODO],
      ["Top skills for this role", sc.matched.slice(0, 6).join(", ") || TODO],
      ["Skills I am still learning", specific(sc.missing).slice(0, 4).join(", ") || "none flagged"],
      ["Strongest relevant project", best ? best.title + (best.bullets[0] ? ": " + best.bullets[0] : "") : TODO],
      ["Why this role (draft, edit it)", "I want to build practical experience in " + (sc.matched.slice(0, 2).join(" and ") || "software") + " on real problems. The " + roleOf(posting) + " fits the projects I have already built, and I want to go further with a strong team."],
      ["How did you hear about us", TODO], ["Reference / referee", TODO]
    ].map(function (r) { return { label: r[0], value: r[1] }; });
  }

  const api = { extractSkills: extractSkills, parseCV: parseCV, parsePostings: parsePostings, score: score, tailoredCV: tailoredCV, coverLetter: coverLetter, answerSheet: answerSheet, rankItems: rankItems, shortOrg: shortOrg, heading: heading, specific: specific };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.KitEngine = api;
})(typeof window !== "undefined" ? window : globalThis);
