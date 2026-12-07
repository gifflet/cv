let currentLang = 'pt';
let config = { themes: {}, layout: {} };

const toggle = document.getElementById('theme-toggle');

toggle.addEventListener('click', () => {
    const light = !document.body.classList.contains('light-theme');
    document.body.classList.toggle('light-theme', light);
    document.body.classList.toggle('dark-theme', !light);
    toggle.classList.toggle('fa-moon', light);
    toggle.classList.toggle('fa-sun', !light);
    applyColors();
});

async function loadJson(path) {
    try {
        const response = await fetch(path);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error(`Error loading ${path}: ${error}`);
        return null;
    }
}

// Aplica as cores do tema ativo; valores ausentes ou inválidos ficam com o padrão do CSS
function applyColors() {
    const theme = document.body.classList.contains('light-theme') ? 'light' : 'dark';
    const toVariable = key => `--${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`;
    // Limpa as cores do tema anterior antes de aplicar as do atual
    Object.values(config.themes ?? {}).flatMap(Object.keys)
        .forEach(key => document.body.style.removeProperty(toVariable(key)));
    Object.entries(config.themes?.[theme] ?? {}).forEach(([key, value]) => {
        if (CSS.supports('color', value)) {
            document.body.style.setProperty(toVariable(key), value);
        }
    });
}

// Ordem e visibilidade das seções: o que não estiver em layout.sections fica oculto
function applyLayout() {
    const { maxWidth, sections } = config.layout ?? {};
    if (maxWidth && CSS.supports('max-width', maxWidth)) {
        document.body.style.setProperty('--max-width', maxWidth);
    }
    if (!Array.isArray(sections)) return;
    const container = document.querySelector('.container');
    container.querySelectorAll('section').forEach(section => { section.hidden = !sections.includes(section.id); });
    sections.forEach(id => {
        const section = document.getElementById(id);
        if (section && section.tagName === 'SECTION') container.appendChild(section);
    });
}

async function changeLanguage(lang) {
    const data = await loadJson(`i18n/${lang}.json`);
    if (!data) return;
    currentLang = lang;
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
    document.querySelectorAll('.language-selector button').forEach(btn => {
        btn.classList.toggle('active', btn.id === `${lang}-lang`);
    });
    renderContent(data);
}

function renderContent(data) {
    const render = (id, icon, html) => {
        document.getElementById(id).innerHTML = `<h3><i class="fas ${icon}"></i> ${data.sections[id]}</h3>${html}`;
    };
    const list = items => `<ul>${items.map(item => `<li>${item}</li>`).join('')}</ul>`;

    document.getElementById('personal-info').innerHTML = `
        <h1 class="name">${data.personalInfo.name}</h1>
        <h2 class="title">${data.personalInfo.title}</h2>
        <div class="contacts">
            ${data.personalInfo.contacts.map(contact => `
                <p><i class="${contact.icon}"></i> <a href="${contact.href}" ${contact.type === 'github' ? 'target="_blank" rel="noopener"' : ''}>${contact.value}</a></p>
            `).join('')}
        </div>
    `;

    render('summary', 'fa-user', `<div class="card">${data.summary.map(block => typeof block === 'string'
        ? `<p>${block}</p>`
        : `<p>${block.title}</p>${list(block.items)}`).join('')}</div>`);

    // As primeiras N experiências ficam abertas; as demais abrem com um clique
    const expanded = config.layout?.expandedExperiences ?? data.experience.length;
    render('experience', 'fa-briefcase', data.experience.map((exp, index) => `
        <details class="card" ${index < expanded ? 'open' : ''}>
            <summary><h4>${exp.title}</h4> <span class="meta">· ${exp.company} · ${exp.type} · ${exp.period}</span></summary>
            ${list(exp.responsibilities)}
        </details>
    `).join(''));

    render('projects', 'fa-diagram-project', `<div class="grid">${data.projects.map(project => `
        <div class="card">
            <h4><a href="${project.url}" target="_blank" rel="noopener">${project.name}</a></h4>
            <p>${project.description}</p>
        </div>
    `).join('')}</div>`);

    render('skills', 'fa-code', `<div class="card skills">${data.skills.map(skill => `
        <p><i class="fas ${skill.icon}"></i> <strong>${skill.category}:</strong> ${skill.items.join(', ')}</p>
    `).join('')}</div>`);

    render('education', 'fa-graduation-cap', `<div class="grid">${data.education.map(edu => `
        <div class="card">
            <p><strong>${edu.institution}</strong> - ${edu.course}</p>
            <p class="period">${edu.period} (${edu.status})</p>
        </div>
    `).join('')}</div>`);

    render('languages', 'fa-language', `<div class="card">${data.languages.map(l => `<p><strong>${l.name}</strong> - ${l.level}</p>`).join('')}</div>`);
}

// Na impressão, abre todas as experiências para nada ficar de fora
window.addEventListener('beforeprint', () => {
    document.querySelectorAll('details').forEach(item => { item.open = true; });
});

document.addEventListener('DOMContentLoaded', async () => {
    document.getElementById('en-lang').addEventListener('click', () => changeLanguage('en'));
    document.getElementById('pt-lang').addEventListener('click', () => changeLanguage('pt'));

    config = (await loadJson('config.json')) ?? config;
    applyColors();
    applyLayout();
    await changeLanguage(currentLang);
});
