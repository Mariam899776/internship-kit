# Internship Kit

Paste your CV, choose internships, and get for each one a tailored one-page CV, a cover letter and a copy-ready answer sheet. It never submits an application: you review and send.

- Runs fully in the browser. No server, no accounts, no API key. Your CV is saved only in your own browser storage.
- Matching is keyword based. It reorders and phrases what you already wrote and never adds skills you did not list.
- The starter list has Egypt (companies, MCIT, ITI, ITIDA programmes) and abroad or remote programmes. Each was checked on its official page on 5 Dec 2026, with an honest status: open now, check the page, not open now, or graduates only. Always confirm deadlines and rules on the official page.
- No job board scraping. You can paste your own postings.

## The problem

Tailoring a CV for each internship takes an hour of copy and paste, so most people send the same one everywhere. This tool does the tailoring from the CV you already wrote, and never invents experience you do not have.

## Stack

Plain JavaScript, HTML and CSS. No framework, no bundler, no dependencies. The whole app is four files loaded by `index.html`.

## Run locally

Open `index.html` in a browser. That is the whole setup.

Tests:

```bash
node test/engine.test.js
```

## How it works

1. You paste your CV text and add the internships you care about, either from the starter list or by pasting a posting.
2. `engine.js` pulls the skills, tools and numbers out of your CV, scores each internship against them by keyword overlap, and picks the lines of your CV that are worth keeping for that internship.
3. For each internship it produces three outputs: a one-page CV reordered for that role, a cover letter built from your own sentences, and a short answer sheet for application questions.
4. Everything is rendered in the page, so you copy or print what you need.

`data.js` holds the starter list of 16 programmes with their status, deadline and the page each was checked on.

## Tests

```bash
node test/engine.test.js
```

The engine tests cover matching, scoring and the three outputs against a fixed CV and a fixed posting. `test/dom.check.py` is a small check that the page renders the screens it expects.

## Files

```
index.html   the page
app.js       screens, form handling and rendering
engine.js    matching, scoring and the three outputs
data.js      the starter list of internships
style.css    styles
test/        engine tests and a small DOM check
```

## What it does not do

- It does not submit anything anywhere. There is no account, no email sending and no application form filling.
- Matching is keyword based, so it is only as good as the words you wrote. It cannot tell that two different job titles mean the same work.
- The starter list is a snapshot from 5 Dec 2026. Deadlines and eligibility change, and the page always says to confirm on the official page.
- Everything is stored in the browser. Clearing site data clears your CV.

## License

MIT

## How this was built

I chose the idea, wrote the requirements and decided what shipped.
An AI assistant wrote a large part of the code with me, including most of the first drafts.
I reviewed every file, ran the app and the tests, and fixed what broke.
When something did not match what I wanted, I changed it or had it redone.
The limits above are things I ran into while testing, not guesses.
