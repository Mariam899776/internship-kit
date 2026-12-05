const assert = require("assert");
const E = require("../engine.js");
global.window = {}; require("../data.js");
const cv = E.parseCV(window.SAMPLE_CV);
assert.equal(cv.name, "Sample Student");
assert.equal(cv.email, "sample.student@example.com");
assert.ok(cv.github.includes("github.com/sample-student"));
assert.equal(cv.projects.length, 4);
assert.equal(cv.experience.length, 2);
assert.ok(cv.skills.includes("Python") && cv.skills.includes("React") && cv.skills.includes("CNN"));
// "C" must not match inside other words or C++
assert.ok(!E.extractSkills("I like Cats and C++ is fun").includes("C"));
assert.ok(E.extractSkills("C++ and C programming").includes("C"));
assert.ok(E.extractSkills("Go is a language; golang rocks").includes("Go"));
assert.ok(!E.extractSkills("let's go home").includes("Go"));
// scoring: ML posting scores higher for an ML-heavy CV than a mobile posting
const ml = { title: "ML Intern", description: "python tensorflow deep learning cnn data analysis" };
const mob = { title: "Mobile Intern", description: "android kotlin flutter swift" };
const s1 = E.score(cv, ml), s2 = E.score(cv, mob);
assert.ok(s1.pct > s2.pct, "ml " + s1.pct + " vs mobile " + s2.pct);
assert.ok(s1.matched.includes("TensorFlow") && s2.missing.includes("Kotlin"));
// tailoring: project order follows the posting
const html = E.tailoredCV(cv, ml, s1);
assert.ok(html.indexOf("Image classifier") < html.indexOf("Appointment booking"));
const html2 = E.tailoredCV(cv, { title: "Web Intern", description: "react node.js sql javascript" }, E.score(cv, { title: "Web Intern", description: "react node.js sql javascript" }));
assert.ok(html2.indexOf("Appointment booking") < html2.indexOf("Image classifier"));
// never invents skills the CV lacks in the summary
assert.ok(!E.tailoredCV(cv, mob, s2).includes("Kotlin</b>"));
assert.ok(E.coverLetter(cv, mob, s2).includes("not yet worked deeply with Android, Flutter and Kotlin"));
assert.ok(E.coverLetter(cv, mob, s2).includes("show how I build and finish"));
assert.ok(E.coverLetter(cv, ml, s1).includes("show this in practice"));
// polish: salutation, no double brackets, no generic words in the "not yet" sentence
const cern = { title: "Summer Student Programme", company: "CERN, Geneva", description: "software python c++ data analysis research algorithms linux" };
const sc3 = E.score(cv, cern), L = E.coverLetter(cv, cern, sc3, { availability: "21 June to 21 August 2027" });
assert.ok(L.startsWith("Dear CERN Recruitment Team,"), L.slice(0, 40));
assert.ok(!/\)\s*\(/.test(L), "double brackets");
assert.ok(!/not yet worked deeply with[^.]*(Algorithms|Research)/.test(L));
assert.ok(L.includes("21 June to 21 August 2027") && !L.includes("[add your dates]"));
assert.ok(L.includes("One is Honeypot (Python, Linux, networking): logged fake SSH"));
assert.ok(E.coverLetter(cv, cern, sc3).includes("[add your dates]"));
// every starter entry is well formed
global.window = global.window || {}; require("../data.js");
window.STARTER.forEach(function (x) {
  ["id", "group", "title", "company", "where", "url", "deadline", "status", "statusNote", "eligibility", "description"].forEach(function (k) { assert.ok(x[k], x.id + " missing " + k); });
  assert.ok(/^https:\/\//.test(x.url), x.id + " url");
  assert.ok(["open", "check", "closed", "graduate"].indexOf(x.status) >= 0, x.id + " status");
  assert.ok(["egypt", "abroad"].indexOf(x.group) >= 0);
});
assert.equal(new Set(window.STARTER.map(function (x) { return x.id; })).size, window.STARTER.length);
assert.ok(window.STARTER.filter(function (x) { return x.group === "egypt"; }).length >= 8);
const eta = window.STARTER.find(x => x.id === "eg-eta"), Le = E.coverLetter(cv, eta, E.score(cv, eta));
assert.ok(Le.startsWith("Dear Egyptian Talents Academy Recruitment Team,"), Le.slice(0, 60));
assert.ok(!/at the Egyptian Talents Academy at/.test(Le) && !Le.includes("NTI with Huawei"));
// headings: one org name, no duplicated variants
const hd = E.heading(eta); assert.equal(hd.sub, ""); assert.equal(hd.title, "Egyptian Talents Academy (Huawei and NTI)");
assert.equal(E.heading(window.STARTER.find(x => x.id === "cern-ssp")).sub, "CERN, Geneva");
// no raw or double-escaped entities in any generated text, for every starter entry
const ENT = /&[a-zA-Z#0-9]+;/;
window.STARTER.forEach(function (x) {
  const s = E.score(cv, x), h = E.heading(x);
  assert.ok(!ENT.test(h.title + h.sub), x.id + " heading");
  assert.ok(!ENT.test(E.coverLetter(cv, x, s, { availability: "June & July" })), x.id + " letter");
  E.answerSheet(cv, x, s).forEach(function (r) { assert.ok(!ENT.test(r.label + r.value), x.id + " sheet " + r.label); });
  assert.ok(!/&amp;(amp|lt|gt|quot|middot);/.test(E.tailoredCV(cv, x, s)), x.id + " cv double escape");
  assert.ok(!/(.{12,}) \1/i.test(h.title + " " + h.sub), x.id + " duplicated heading");
});
// posting parser
const ps = E.parsePostings("Backend Intern @ Acme\nhttps://acme.test/job\nNode.js and SQL\n---\nData Intern - Beta\nPython pandas");
assert.equal(ps.length, 2); assert.equal(ps[0].company, "Acme"); assert.equal(ps[0].url, "https://acme.test/job");
// answer sheet marks unknowns
assert.ok(E.answerSheet(cv, ml, s1).find(r => r.label === "Visa / work permit").value === "[fill in]");
// html escaping
const evil = E.parseCV("<script>x</script>\nme@x.com\nProjects\n- <img src=x onerror=1>");
assert.ok(!E.tailoredCV(evil, ml, E.score(evil, ml)).includes("<script>"));
console.log("all engine tests passed");
