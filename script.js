// Variabili globali per i dati
let dateData = null;
let countriesData = null;
let queriesData = null;
let pagesData = null;
let devicesData = null;
let brandKeyword = '';

// Festività italiane e internazionali
const holidays = [
    { name: "Natale", start: "12-20", end: "01-10", emoji: "🎄" },
    { name: "Black Friday", start: "11-20", end: "12-02", emoji: "🛍️" },
    { name: "Saldi Invernali", start: "01-05", end: "02-28", emoji: "🏷️" },
    { name: "San Valentino", start: "02-10", end: "02-18", emoji: "💕" },
    { name: "Festa della Mamma", start: "05-05", end: "05-15", emoji: "👩‍👧‍👦" },
    { name: "Saldi Estivi", start: "07-01", end: "08-31", emoji: "☀️" },
    { name: "Back to School", start: "08-15", end: "09-15", emoji: "📚" },
    { name: "Halloween", start: "10-20", end: "11-05", emoji: "🎃" },
    { name: "Festa del Papà", start: "03-15", end: "03-25", emoji: "👨‍👧‍👦" }
];

// Diagnostica CDN
function checkCDNLibraries() {
    console.log('🔍 Verifica librerie CDN...');
    
    if (typeof Chart !== 'undefined') {
        console.log('✅ Chart.js caricato correttamente');
    } else {
        console.error('❌ Chart.js non caricato');
    }
    
    if (typeof L !== 'undefined') {
        console.log('✅ Leaflet caricato correttamente');
    } else {
        console.error('❌ Leaflet non caricato');
    }
}

// Inizializzazione
document.addEventListener('DOMContentLoaded', function() {
    checkCDNLibraries();
    initializeEventListeners();
    initializeTabs();
});

function initializeEventListeners() {
    document.getElementById('dateFile').addEventListener('change', (e) => handleFileUpload(e, 'date'));
    document.getElementById('countriesFile').addEventListener('change', (e) => handleFileUpload(e, 'countries'));
    document.getElementById('queriesFile').addEventListener('change', (e) => handleFileUpload(e, 'queries'));
    document.getElementById('pagesFile').addEventListener('change', (e) => handleFileUpload(e, 'pages'));
    document.getElementById('devicesFile').addEventListener('change', (e) => handleFileUpload(e, 'devices'));

    document.getElementById('analyzeBtn').addEventListener('click', startAnalysis);

    document.getElementById('brandKeyword').addEventListener('input', (e) => {
        brandKeyword = e.target.value.toLowerCase().trim();
    });

    const startDate = document.getElementById('startDate');
    const endDate = document.getElementById('endDate');
    const metricSelect = document.getElementById('metricSelect');
    const mapMetric = document.getElementById('mapMetric');
    const brandFilter = document.getElementById('brandFilter');
    const categoryMetric = document.getElementById('categoryMetric');
    const opportunityBrandFilter = document.getElementById('opportunityBrandFilter');
    const minImpressions = document.getElementById('minImpressions');
    const maxCTR = document.getElementById('maxCTR');
    const countryFilter = document.getElementById('countryFilter');
    const minPerformance = document.getElementById('minPerformance');
    const excludeFilter = document.getElementById('excludeFilter');

    if (startDate) startDate.addEventListener('change', updateTrendChart);
    if (endDate) endDate.addEventListener('change', updateTrendChart);
    if (metricSelect) metricSelect.addEventListener('change', updateTrendChart);
    if (mapMetric) mapMetric.addEventListener('change', updateGeographicChart);
    if (brandFilter) brandFilter.addEventListener('change', updateIntentCharts);
    if (categoryMetric) categoryMetric.addEventListener('change', updateCategoryChart);
    if (opportunityBrandFilter) opportunityBrandFilter.addEventListener('change', updateOpportunities);
    if (minImpressions) minImpressions.addEventListener('change', updateOpportunities);
    if (maxCTR) maxCTR.addEventListener('change', updateOpportunities);
    if (countryFilter) countryFilter.addEventListener('change', updateGeographicChart);
    if (minPerformance) minPerformance.addEventListener('change', updateGeographicChart);
    if (excludeFilter) excludeFilter.addEventListener('change', updateCategoryChart);
}

function initializeTabs() {
    const tabs = document.querySelectorAll('.tab');
    const tabContents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(tc => tc.classList.remove('active'));
            
            tab.classList.add('active');
            const targetTab = document.getElementById(tab.dataset.tab);
            if (targetTab) {
                targetTab.classList.add('active');
            }
        });
    });
}

function handleFileUpload(event, type) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const csv = e.target.result;
            const data = parseCSV(csv);
            
            switch(type) {
                case 'date':
                    dateData = data;
                    break;
                case 'countries':
                    // MODIFICA: Calcola CTR se non presente
                    countriesData = data.map(country => {
                        if (!country.CTR && country.Clic && country.Impressioni) {
                            country.CTR = country.Impressioni > 0 ? 
                                parseFloat((country.Clic / country.Impressioni * 100).toFixed(2)) : 0;
                        } else if (country.CTR && typeof country.CTR === 'string') {
                            country.CTR = parseFloat(country.CTR.toString().replace('%', ''));
                        }
                        return country;
                    });
                    break;
                case 'queries':
                    queriesData = data;
                    break;
                case 'pages':
                    pagesData = data;
                    break;
                case 'devices':
                    devicesData = data;
                    break;
            }
            
            checkAllFilesLoaded();
            updateButtonText(event.target, '✅ Caricato');
            console.log(`✅ File ${type} caricato con successo:`, data.length, 'righe');
        } catch (error) {
            console.error(`❌ Errore caricamento file ${type}:`, error);
            updateButtonText(event.target, '❌ Errore');
        }
    };
    reader.readAsText(file);
}

function parseCSV(csv) {
    const lines = csv.trim().split('\n');
    if (lines.length < 2) throw new Error('File CSV vuoto o non valido');
    
    const headers = lines[0].split(',');
    const data = [];

    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',');
        const row = {};
        
        headers.forEach((header, index) => {
            let value = values[index] || '';
            const cleanHeader = header.replace(/"/g, '').trim();
            
            if (cleanHeader.includes('Clic') || cleanHeader.includes('Impressioni')) {
                value = parseInt(value.replace(/"/g, '').replace(/\./g, '')) || 0;
            } else if (cleanHeader === 'CTR') {
                value = parseFloat(value.replace('%', '').replace(/"/g, '')) || 0;
            } else if (cleanHeader === 'Posizione') {
                value = parseFloat(value.replace(/"/g, '')) || 0;
            } else {
                value = value.replace(/"/g, '');
            }
            
            row[cleanHeader] = value;
        });
        
        if (Object.keys(row).length > 0) {
            data.push(row);
        }
    }
    
    return data;
}

function checkAllFilesLoaded() {
    const allLoaded = dateData && countriesData && queriesData && pagesData && devicesData;
    const analyzeBtn = document.getElementById('analyzeBtn');
    if (analyzeBtn) {
        analyzeBtn.disabled = !allLoaded;
    }
    
    if (allLoaded) {
        console.log('✅ Tutti i file caricati correttamente');
    }
}

function updateButtonText(input, text) {
    const button = input.previousElementSibling || input.parentElement;
    if (button && button.tagName === 'BUTTON') {
        const originalText = button.innerHTML;
        button.innerHTML = text;
        setTimeout(() => {
            button.innerHTML = originalText;
        }, 2000);
    }
}

function startAnalysis() {
    console.log('🚀 Avvio analisi...');
    const loading = document.getElementById('loading');
    if (loading) loading.classList.add('show');
    
    setTimeout(() => {
        if (loading) loading.classList.remove('show');
        const analysisSection = document.getElementById('analysisSection');
        if (analysisSection) {
            analysisSection.classList.remove('hidden');
            
            initializeTrendAnalysis();
            initializeGeographicAnalysis();
            initializeIntentAnalysis();
            initializeBusinessIntelligence();
            
            analysisSection.scrollIntoView({ behavior: 'smooth' });
            console.log('✅ Analisi completata');
        }
    }, 2000);
}

function initializeTrendAnalysis() {
    if (!dateData || dateData.length === 0) {
        console.warn('⚠️ Dati date non disponibili per trend analysis');
        return;
    }
    
    console.log('📈 Inizializzazione trend analysis...');
    
    const dates = dateData.map(d => d.Data).sort();
    const startDateInput = document.getElementById('startDate');
    const endDateInput = document.getElementById('endDate');
    
    if (startDateInput && endDateInput) {
        startDateInput.value = dates[0];
        endDateInput.value = dates[dates.length - 1];
    }
    
    identifyBusinessEvents();
    initializeHolidaysAnalysis();
    updateTrendChart();
    calculateSeasonalityStats();
}

function initializeHolidaysAnalysis() {
    if (!dateData || dateData.length === 0) return;
    
    const holidaysContainer = document.getElementById('holidaysButtons');
    if (!holidaysContainer) return;
    
    holidaysContainer.innerHTML = `
        <button class="holiday-btn reset-btn" onclick="resetHolidayFilter()">
            🔄 Mostra Tutto
        </button>
        ${holidays.map(holiday => `
            <button class="holiday-btn" data-holiday="${holiday.name}" onclick="analyzeHoliday('${holiday.name}')">
                ${holiday.emoji} ${holiday.name}
            </button>
        `).join('')}
    `;
}

function analyzeHoliday(holidayName) {
    if (!dateData || dateData.length === 0) return;
    
    const holiday = holidays.find(h => h.name === holidayName);
    if (!holiday) return;
    
    document.querySelectorAll('.holiday-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-holiday="${holidayName}"]`).classList.add('active');
    
    const availableDates = dateData.map(d => new Date(d.Data)).sort((a, b) => a - b);
    const minYear = availableDates[0].getFullYear();
    const maxYear = availableDates[availableDates.length - 1].getFullYear();
    
    let holidayDates = [];
    
    for (let year = minYear; year <= maxYear; year++) {
        let startDate, endDate;
        
        if (holiday.start.startsWith('12') && holiday.end.startsWith('01')) {
            startDate = new Date(`${year}-${holiday.start}`);
            endDate = new Date(`${year + 1}-${holiday.end}`);
        } else {
            startDate = new Date(`${year}-${holiday.start}`);
            endDate = new Date(`${year}-${holiday.end}`);
        }
        
        const currentDate = new Date(startDate);
        while (currentDate <= endDate) {
            if (currentDate >= availableDates[0] && currentDate <= availableDates[availableDates.length - 1]) {
                holidayDates.push(new Date(currentDate));
            }
            currentDate.setDate(currentDate.getDate() + 1);
        }
    }
    
    const holidayData = dateData.filter(d => {
        const date = new Date(d.Data);
        return holidayDates.some(hDate => 
            date.getFullYear() === hDate.getFullYear() &&
            date.getMonth() === hDate.getMonth() &&
            date.getDate() === hDate.getDate()
        );
    });
    
    console.log(`🎄 ${holidayName}: Trovati ${holidayData.length} giorni nel periodo`);
    
    if (holidayData.length === 0) {
        alert(`Nessun dato trovato per il periodo ${holidayName}`);
        return;
    }
    
    const totalClicks = holidayData.reduce((sum, d) => sum + d.Clic, 0);
    const totalImpressions = holidayData.reduce((sum, d) => sum + d.Impressioni, 0);
    const avgCTR = totalImpressions > 0 ? (totalClicks / totalImpressions * 100).toFixed(2) : 0;
    const avgPosition = holidayData.length > 0 ? (holidayData.reduce((sum, d) => sum + d.Posizione, 0) / holidayData.length).toFixed(1) : 0;
    
    const statsContainer = document.getElementById('holidayStats');
    if (statsContainer) {
        statsContainer.innerHTML = `
            <div class="holiday-stat-card">
                <div class="holiday-stat-value">${totalClicks.toLocaleString()}</div>
                <div class="holiday-stat-label">Clic Totali ${holidayName}</div>
            </div>
            <div class="holiday-stat-card">
                <div class="holiday-stat-value">${totalImpressions.toLocaleString()}</div>
                <div class="holiday-stat-label">Impressioni Totali</div>
            </div>
            <div class="holiday-stat-card">
                <div class="holiday-stat-value">${avgCTR}%</div>
                <div class="holiday-stat-label">CTR Medio</div>
            </div>
            <div class="holiday-stat-card">
                <div class="holiday-stat-value">${avgPosition}</div>
                <div class="holiday-stat-label">Posizione Media</div>
            </div>
        `;
    }
    
    const sortedHolidayData = holidayData.sort((a, b) => new Date(a.Data) - new Date(b.Data));
    const startDateInput = document.getElementById('startDate');
    const endDateInput = document.getElementById('endDate');
    
    if (startDateInput && endDateInput && sortedHolidayData.length > 0) {
        startDateInput.value = sortedHolidayData[0].Data;
        endDateInput.value = sortedHolidayData[sortedHolidayData.length - 1].Data;
        updateTrendChart();
    }
    
    console.log(`🎄 Analisi ${holidayName}: ${holidayData.length} giorni, ${totalClicks.toLocaleString()} clic`);
}

function resetHolidayFilter() {
    document.querySelectorAll('.holiday-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector('.reset-btn').classList.add('active');
    
    const dates = dateData.map(d => d.Data).sort();
    const startDateInput = document.getElementById('startDate');
    const endDateInput = document.getElementById('endDate');
    
    if (startDateInput && endDateInput) {
        startDateInput.value = dates[0];
        endDateInput.value = dates[dates.length - 1];
        updateTrendChart();
    }
    
    const statsContainer = document.getElementById('holidayStats');
    if (statsContainer) {
        statsContainer.innerHTML = '';
    }
    
    console.log('🔄 Reset filtro festività - mostra tutti i dati originali');
}

function identifyBusinessEvents() {
    if (!dateData || dateData.length === 0) return;
    
    const events = [];
    const sortedData = dateData.sort((a, b) => new Date(a.Data) - new Date(b.Data));
    
    for (let i = 1; i < sortedData.length - 1; i++) {
        const current = sortedData[i];
        const prev = sortedData[i-1];
        const next = sortedData[i+1];
        
        if (current.Clic > prev.Clic * 1.5 && current.Clic > next.Clic * 1.2) {
            events.push({
                date: current.Data,
                type: 'peak',
                description: `Picco di traffico: ${current.Clic.toLocaleString()} clic`,
                value: current.Clic
            });
        }
        
        if (current.Clic < prev.Clic * 0.7 && current.Clic < next.Clic * 0.8) {
            events.push({
                date: current.Data,
                type: 'drop',
                description: `Calo significativo: ${current.Clic.toLocaleString()} clic`,
                value: current.Clic
            });
        }
    }
    
    const eventsContainer = document.getElementById('businessEvents');
    if (eventsContainer) {
        eventsContainer.innerHTML = events.slice(0, 10).map(event => `
            <div class="event-item" onclick="filterByDate('${event.date}')">
                <strong>${event.date}</strong> - ${event.description}
                <span style="color: ${event.type === 'peak' ? '#4ecdc4' : '#ff6b6b'}">
                    ${event.type === 'peak' ? '📈' : '📉'}
                </span>
            </div>
        `).join('');
    }
}

function filterByDate(date) {
    const startDateInput = document.getElementById('startDate');
    const endDateInput = document.getElementById('endDate');
    
    if (startDateInput && endDateInput) {
        startDateInput.value = date;
        endDateInput.value = date;
        updateTrendChart();
    }
}

function updateTrendChart() {
    if (!dateData || dateData.length === 0 || typeof Chart === 'undefined') {
        console.warn('⚠️ Chart.js non disponibile o dati mancanti');
        return;
    }
    
    const startDateInput = document.getElementById('startDate');
    const endDateInput = document.getElementById('endDate');
    const metricSelectInput = document.getElementById('metricSelect');
    
    const startDate = startDateInput ? startDateInput.value : '';
    const endDate = endDateInput ? endDateInput.value : '';
    const metric = metricSelectInput ? metricSelectInput.value : 'clicks';
    
    let filteredData = [...dateData];
    if (startDate && endDate) {
        filteredData = dateData.filter(d => {
            const currentDate = d.Data;
            return currentDate >= startDate && currentDate <= endDate;
        });
        console.log(`📅 Periodo isolato: ${startDate} - ${endDate}, dati: ${filteredData.length} giorni`);
        console.log(`📊 Clic totali periodo: ${filteredData.reduce((sum, d) => sum + d.Clic, 0).toLocaleString()}`);
    }
    
    const sortedData = filteredData.sort((a, b) => new Date(a.Data) - new Date(b.Data));
    
    const canvas = document.getElementById('trendChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    if (window.trendChart instanceof Chart) {
        window.trendChart.destroy();
    }
    
    const metricMap = {
        'clicks': 'Clic',
        'impressions': 'Impressioni', 
        'ctr': 'CTR',
        'position': 'Posizione'
    };
    
    window.trendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: sortedData.map(d => d.Data),
            datasets: [{
                label: `${metricMap[metric]} (${sortedData.length} giorni)`,
                data: sortedData.map(d => d[metricMap[metric]]),
                borderColor: '#4ecdc4',
                backgroundColor: 'rgba(78, 205, 196, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: '#ffffff' }
                },
                tooltip: {
                    callbacks: {
                        afterLabel: function(context) {
                            const item = sortedData[context.dataIndex];
                            return [
                                `Clic: ${item.Clic.toLocaleString()}`,
                                `Impressioni: ${item.Impressioni.toLocaleString()}`,
                                `CTR: ${item.CTR}%`,
                                `Posizione: ${item.Posizione}`
                            ];
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: { color: '#ffffff' },
                    grid: { color: '#333' }
                },
                y: {
                    ticks: { color: '#ffffff' },
                    grid: { color: '#333' }
                }
            }
        }
    });
}

function calculateSeasonalityStats() {
    if (!dateData || dateData.length === 0) return;
    
    const dailyData = {};
    const weeklyData = { weekend: 0, weekday: 0 };
    let peakDays = 0;
    
    dateData.forEach(d => {
        const date = new Date(d.Data);
        const dayOfWeek = date.getDay();
        const dayName = date.toLocaleDateString('it-IT', { weekday: 'long' });
        
        if (!dailyData[dayName]) dailyData[dayName] = [];
        dailyData[dayName].push(d.Clic);
        
        if (dayOfWeek === 0 || dayOfWeek === 6) {
            weeklyData.weekend += d.Clic;
        } else {
            weeklyData.weekday += d.Clic;
        }
        
        if (d.Clic > 3000) peakDays++;
    });
    
    const allClicks = dateData.map(d => d.Clic);
    const mean = allClicks.reduce((a, b) => a + b, 0) / allClicks.length;
    const variance = allClicks.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / allClicks.length;
    const cv = Math.sqrt(variance) / mean;
    
    const seasonalityScoreEl = document.getElementById('seasonalityScore');
    const peakDaysEl = document.getElementById('peakDays');
    const weekendVsWeekdayEl = document.getElementById('weekendVsWeekday');
    
    if (seasonalityScoreEl) seasonalityScoreEl.textContent = (cv * 100).toFixed(1) + '%';
    if (peakDaysEl) peakDaysEl.textContent = peakDays;
    if (weekendVsWeekdayEl) {
        weekendVsWeekdayEl.textContent = ((weeklyData.weekend / weeklyData.weekday) * 100).toFixed(0) + '%';
    }
}

function initializeGeographicAnalysis() {
    if (!countriesData || countriesData.length === 0) {
        console.warn('⚠️ Dati paesi non disponibili per geographic analysis');
        return;
    }
    
    console.log('🗺️ Inizializzazione geographic analysis...');
    
    updateGeographicChart();
    calculateGeographicStats();
    updateGeographicInsights(countriesData);
}

// MODIFICA: Funzione per filtrare mercati di opportunità (alto impression, basso CTR)
function filterOpportunityMarkets() {
    if (!countriesData || countriesData.length === 0) return;
    
    // Reset filtri
    const countryFilterSelect = document.getElementById('countryFilter');
    const minPerformanceInput = document.getElementById('minPerformance');
    
    if (countryFilterSelect) countryFilterSelect.value = 'all';
    if (minPerformanceInput) minPerformanceInput.value = '5000';
    
    updateGeographicChart();
    
    // Scroll to chart
    document.getElementById('geographicChart').scrollIntoView({ behavior: 'smooth' });
}

function updateGeographicChart() {
    if (!countriesData || countriesData.length === 0 || typeof Chart === 'undefined') {
        console.warn('⚠️ Dati paesi non disponibili per geographic chart');
        return;
    }
    
    const mapMetricSelect = document.getElementById('mapMetric');
    const countryFilterSelect = document.getElementById('countryFilter');
    const minPerformanceInput = document.getElementById('minPerformance');
    
    const metric = mapMetricSelect ? mapMetricSelect.value : 'clicks';
    const countryFilter = countryFilterSelect ? countryFilterSelect.value : 'all';
    const minPerformance = minPerformanceInput ? parseInt(minPerformanceInput.value) || 0 : 100;
    
    const metricMap = {
        'clicks': 'Clic',
        'impressions': 'Impressioni', 
        'ctr': 'CTR'
    };
    
    let filteredCountries = [...countriesData];
    
    // CORREZIONE: Filtro minPerformance solo per clicks/impressions, non per CTR
    if (metric === 'clicks' || metric === 'impressions') {
        filteredCountries = filteredCountries.filter(c => c[metricMap[metric]] >= minPerformance);
    }
    // Per CTR, mostriamo tutti i paesi (CTR è una percentuale 0-100%, non serve filtro minPerformance)
    
    if (countryFilter === 'top10') {
        filteredCountries = filteredCountries.slice(0, 10);
    } else if (countryFilter === 'europe') {
        const europeanCountries = ['Italia', 'Germania', 'Francia', 'Spagna', 'Regno Unito', 'Paesi Bassi', 'Belgio', 'Austria', 'Svizzera', 'Polonia', 'Portogallo', 'Repubblica Ceca'];
        filteredCountries = filteredCountries.filter(c => europeanCountries.includes(c.Paese));
    } else if (countryFilter === 'americas') {
        const americanCountries = ['Stati Uniti', 'Canada', 'Messico', 'Brasile', 'Argentina', 'Cile', 'Colombia'];
        filteredCountries = filteredCountries.filter(c => americanCountries.includes(c.Paese));
    }
    
    console.log(`🗺️ Grafico geografico: ${filteredCountries.length} paesi, metrica: ${metric}`);
    
    const canvas = document.getElementById('geographicChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    if (window.geographicChart instanceof Chart) {
        window.geographicChart.destroy();
    }
    
    const topCountries = filteredCountries.slice(0, 15);
    
    if (topCountries.length === 0) {
        canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
        return;
    }
    
    const values = topCountries.map(c => c[metricMap[metric]]);
    const maxValue = Math.max(...values);
    const minValue = Math.min(...values);
    
    const backgroundColors = topCountries.map(country => {
        const value = country[metricMap[metric]];
        const intensity = maxValue > minValue ? (value - minValue) / (maxValue - minValue) : 0.5;
        
        if (intensity > 0.8) return '#ff6b6b';
        if (intensity > 0.6) return '#ff9a9e';
        if (intensity > 0.4) return '#4ecdc4';
        if (intensity > 0.2) return '#a8e6cf';
        return '#95e1d3';
    });
    
    window.geographicChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: topCountries.map(c => c.Paese),
            datasets: [{
                label: `${metricMap[metric]} per Paese (${topCountries.length} paesi)`,
                data: values,
                backgroundColor: backgroundColors,
                borderColor: backgroundColors.map(color => color.replace('0.8', '1')),
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'y',
            plugins: {
                legend: {
                    labels: { color: '#ffffff' }
                },
                tooltip: {
                    callbacks: {
                        afterLabel: function(context) {
                            const country = topCountries[context.dataIndex];
                            return [
                                `Clic: ${country.Clic.toLocaleString()}`,
                                `Impressioni: ${country.Impressioni.toLocaleString()}`,
                                `CTR: ${country.CTR}%`
                            ];
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: { color: '#ffffff' },
                    grid: { color: '#333' }
                },
                y: {
                    ticks: { 
                        color: '#ffffff',
                        font: { size: 11 }
                    },
                    grid: { color: '#333' }
                }
            }
        }
    });
    
    updateGeographicInsights(filteredCountries);
}

function calculateGeographicStats() {
    if (!countriesData || countriesData.length === 0) return;
    
    const topCountry = countriesData[0];
    const topCountryEl = document.getElementById('topCountry');
    if (topCountryEl) topCountryEl.textContent = topCountry.Paese;
    
    // MODIFICA: Calcolo corretto mercati opportunità con CTR
    const opportunities = countriesData.filter(c => 
        c.Impressioni > 10000 && parseFloat(c.CTR) < 2
    ).length;
    const opportunityMarketsEl = document.getElementById('opportunityMarkets');
    if (opportunityMarketsEl) opportunityMarketsEl.textContent = opportunities;
    
    // Calcolo mercati emergenti
    const emerging = countriesData.filter(c => 
        c.Impressioni > 5000 && c.Impressioni <= 10000 && parseFloat(c.CTR) < 3
    ).length;
    const emergingMarketsEl = document.getElementById('emergingMarkets');
    if (emergingMarketsEl) emergingMarketsEl.textContent = emerging;
    
    const totalClicks = countriesData.reduce((sum, c) => sum + c.Clic, 0);
    const totalImpressions = countriesData.reduce((sum, c) => sum + c.Impressioni, 0);
    const globalCTR = (totalClicks / totalImpressions * 100).toFixed(2);
    const globalCTREl = document.getElementById('globalCTR');
    if (globalCTREl) globalCTREl.textContent = globalCTR + '%';
}

function updateGeographicInsights(filteredCountries) {
    const container = document.getElementById('geographicInsights');
    if (!container || !filteredCountries || filteredCountries.length === 0) return;
    
    const totalCountries = filteredCountries.length;
    const totalClicks = filteredCountries.reduce((sum, c) => sum + c.Clic, 0);
    const totalImpressions = filteredCountries.reduce((sum, c) => sum + c.Impressioni, 0);
    const avgCTR = totalImpressions > 0 ? (totalClicks / totalImpressions * 100).toFixed(2) : 0;
    
    const topPerformer = filteredCountries[0];
    
    const bestCTRCountry = filteredCountries.reduce((best, current) => {
        return parseFloat(current.CTR) > parseFloat(best.CTR) ? current : best;
    });
    
    const emergingMarkets = filteredCountries.filter(c => c.Impressioni > 5000 && parseFloat(c.CTR) < 3).length;
    
    const europeanCountries = ['Italia', 'Germania', 'Francia', 'Spagna', 'Regno Unito', 'Paesi Bassi', 'Belgio', 'Austria', 'Svizzera'];
    const europeClicks = filteredCountries.filter(c => europeanCountries.includes(c.Paese)).reduce((sum, c) => sum + c.Clic, 0);
    const europePercentage = totalClicks > 0 ? ((europeClicks / totalClicks) * 100).toFixed(0) : 0;
    
    container.innerHTML = `
        <div class="insight-card">
            <div class="insight-icon">🏆</div>
            <div class="insight-title">Top Performer</div>
            <div class="insight-value">${topPerformer.Paese}</div>
            <div class="insight-description">${topPerformer.Clic.toLocaleString()} clic • CTR ${topPerformer.CTR}%</div>
        </div>
        
        <div class="insight-card">
            <div class="insight-icon">🎯</div>
            <div class="insight-title">Miglior CTR</div>
            <div class="insight-value">${bestCTRCountry.CTR}%</div>
            <div class="insight-description">${bestCTRCountry.Paese} • ${bestCTRCountry.Clic.toLocaleString()} clic</div>
        </div>
        
        <div class="insight-card">
            <div class="insight-icon">🌍</div>
            <div class="insight-title">Paesi Attivi</div>
            <div class="insight-value">${totalCountries}</div>
            <div class="insight-description">CTR medio globale: ${avgCTR}%</div>
        </div>
        

        <div class="insight-card">
            <div class="insight-icon">🇪🇺</div>
            <div class="insight-title">Europa</div>
            <div class="insight-value">${europePercentage}%</div>
            <div class="insight-description">${europeClicks.toLocaleString()} clic dal continente</div>
        </div>
        
        <div class="insight-card">
            <div class="insight-icon">💫</div>
            <div class="insight-title">Performance Globale</div>
            <div class="insight-value">${(totalClicks/1000).toFixed(0)}K</div>
            <div class="insight-description">Clic totali da tutti i paesi</div>
        </div>
    `;
}

// FUNZIONI PER I MODALI
function showOpportunityModal() {
    if (!countriesData || countriesData.length === 0) return;
    
    const opportunityMarkets = countriesData
        .filter(c => c.Impressioni > 10000 && parseFloat(c.CTR) < 2)
        .sort((a, b) => b.Impressioni - a.Impressioni);
    
    const modalBody = document.getElementById('opportunityModalBody');
    const modal = document.getElementById('opportunityModal');
    
    if (opportunityMarkets.length === 0) {
        modalBody.innerHTML = '<p style="text-align: center; padding: 20px;">Nessun mercato con opportunità trovato.</p>';
    } else {
        let html = `
            <table class="modal-table">
                <thead>
                    <tr>
                        <th>Paese</th>
                        <th>Impressioni</th>
                        <th>Clic</th>
                        <th>CTR</th>
                        <th>Posizione</th>
                        <th>Potenziale</th>
                    </tr>
                </thead>
                <tbody>
        `;

        opportunityMarkets.forEach(market => {
            const potentialClicks = Math.round(market.Impressioni * 0.03);
            const potentialGain = potentialClicks - market.Clic;
            
            html += `
                <tr>
                    <td><strong>${market.Paese}</strong></td>
                    <td>${market.Impressioni.toLocaleString()}</td>
                    <td>${market.Clic.toLocaleString()}</td>
                    <td>${market.CTR}%</td>
                    <td>${market.Posizione.toFixed(1)}</td>
                    <td class="potential-gain">+${potentialGain.toLocaleString()} clic</td>
                </tr>
            `;
        });

        html += `
                </tbody>
            </table>
            <div class="modal-footer-note">
                <p><strong>📊 Mercati con Opportunità:</strong> Paesi con oltre 10.000 impressioni ma CTR inferiore al 2%. Ottimizzando questi mercati potresti aumentare significativamente i clic.</p>
            </div>
        `;

        modalBody.innerHTML = html;
    }

    modal.style.display = 'flex';
}

function closeOpportunityModal() {
    document.getElementById('opportunityModal').style.display = 'none';
}

function showEmergingModal() {
    if (!countriesData || countriesData.length === 0) return;
    
    const emergingMarkets = countriesData
        .filter(c => c.Impressioni > 5000 && c.Impressioni <= 10000 && parseFloat(c.CTR) < 3)
        .sort((a, b) => b.Impressioni - a.Impressioni);
    
    const modalBody = document.getElementById('emergingModalBody');
    const modal = document.getElementById('emergingModal');
    
    if (emergingMarkets.length === 0) {
        modalBody.innerHTML = '<p style="text-align: center; padding: 20px;">Nessun mercato emergente trovato.</p>';
    } else {
        let html = `
            <table class="modal-table">
                <thead>
                    <tr>
                        <th>Paese</th>
                        <th>Impressioni</th>
                        <th>Clic</th>
                        <th>CTR</th>
                        <th>Posizione</th>
                        <th>Potenziale Crescita</th>
                    </tr>
                </thead>
                <tbody>
        `;

        emergingMarkets.forEach(market => {
            const growthPotential = Math.round((10000 - market.Impressioni) / 1000);
            const stars = '⭐'.repeat(Math.min(growthPotential, 10));
            
            html += `
                <tr>
                    <td><strong>${market.Paese}</strong></td>
                    <td>${market.Impressioni.toLocaleString()}</td>
                    <td>${market.Clic.toLocaleString()}</td>
                    <td>${market.CTR}%</td>
                    <td>${market.Posizione.toFixed(1)}</td>
                    <td class="growth-potential">${stars}</td>
                </tr>
            `;
        });

        html += `
                </tbody>
            </table>
            <div class="modal-footer-note">
                <p><strong>🌱 Mercati Emergenti:</strong> Paesi con 5.000-10.000 impressioni e CTR sotto il 3%. Mercati in fase di crescita da monitorare e sviluppare.</p>
            </div>
        `;

        modalBody.innerHTML = html;
    }

    modal.style.display = 'flex';
}

function closeEmergingModal() {
    document.getElementById('emergingModal').style.display = 'none';
}

// Chiusura modali cliccando fuori
window.onclick = function(event) {
    const opportunityModal = document.getElementById('opportunityModal');
    const emergingModal = document.getElementById('emergingModal');
    if (event.target == opportunityModal) {
        opportunityModal.style.display = 'none';
    }
    if (event.target == emergingModal) {
        emergingModal.style.display = 'none';
    }
}

function initializeIntentAnalysis() {
    if (!queriesData || queriesData.length === 0) {
        console.warn('⚠️ Dati query non disponibili per intent analysis');
        return;
    }
    
    console.log('🎯 Inizializzazione intent analysis...');
    updateIntentCharts();
}

// MODIFICA: Nuova classificazione query con 4 intenti
function updateIntentCharts() {
    if (!queriesData || queriesData.length === 0) return;
    
    const brandFilterSelect = document.getElementById('brandFilter');
    const brandFilter = brandFilterSelect ? brandFilterSelect.value : 'all';
    
    let filteredQueries = [...queriesData];
    if (brandFilter !== 'all' && brandKeyword) {
        if (brandFilter === 'brand') {
            filteredQueries = queriesData.filter(q => 
                q['Query più frequenti'].toLowerCase().includes(brandKeyword)
            );
            console.log(`🎯 Filtro BRAND attivo: ${filteredQueries.length} query con "${brandKeyword}"`);
        } else if (brandFilter === 'non-brand') {
            filteredQueries = queriesData.filter(q => 
                !q['Query più frequenti'].toLowerCase().includes(brandKeyword)
            );
            console.log(`🎯 Filtro NON-BRAND attivo: ${filteredQueries.length} query senza "${brandKeyword}"`);
        }
    } else {
        console.log(`🎯 Nessun filtro brand attivo, query totali: ${filteredQueries.length}`);
    }
    
    // MODIFICA: Nuova clusterizzazione a 4 intenti
    const intents = classifyQueryIntentsNew(filteredQueries);
    
    createIntentChart('informationalChart', 'Informazionale', intents.informational, 'informationalKeywords');
    createIntentChart('transactionalChart', 'Transazionale', intents.transactional, 'transactionalKeywords');
    createIntentChart('commercialChart', 'Commerciale', intents.commercial, 'commercialKeywords');
    createIntentChart('navigationalChart', 'Navigazionale', intents.navigational, 'navigationalKeywords');
}

// MODIFICA: Nuova funzione di classificazione a 4 intenti secondo specifiche
function classifyQueryIntentsNew(queries) {
    const informational = [];
    const transactional = [];
    const commercial = [];
    const navigational = [];
    
    // Query Informazionali: ricerca di conoscenza pura
    const informationalTerms = [
        'chi', 'cosa', 'cos è', 'cos\'è', 'che cos è', 'che cos\'è', 'come', 'perché', 'perche', 'quando', 'dove', 'quale', 'quanto',
        'how', 'what', 'when', 'where', 'why', 'who', 'which',
        'come fare', 'come funziona', 'definizione', 'significato', 'storia', 'esempi', 'esempio',
        'guida', 'tutorial', 'consigli', 'suggerimenti', 'spiegazione', 'funzionamento',
        'differenza', 'caratteristiche', 'vantaggi', 'svantaggi',
        'info', 'informazioni', 'sintomi', 'idee', 'origine',
        'meteo', 'orario', 'calcolo', 'traduzione'
    ];
    
    // Query Transazionali: intento di completare un'azione/transazione + CATEGORIE MERCEOLOGICHE
    const transactionalTerms = [
        // SOLO CATEGORIE MERCEOLOGICHE (query tipo "abiti", "rossetti")
        'abiti', 'abbigliamento', 'vestiti', 'magliette', 't-shirt', 'camicie', 'pantaloni', 'jeans',
        'gonne', 'giacche', 'cappotti', 'scarpe', 'sneakers', 'stivali', 'sandali', 'tacchi',
        'borse', 'zaini', 'portafogli', 'accessori', 'rossetti', 'trucco', 'makeup', 'cosmetici',
        'profumi', 'gioielli', 'orologi', 'anelli', 'collane', 'bracciali',
        'smartphone', 'laptop', 'tablet', 'cuffie', 'fotocamera', 'elettrodomestici', 'tv',
        'frigorifero', 'lavatrice', 'mobili', 'divani', 'letti', 'tavoli', 'sedie',
        'libri', 'ebook', 'giocattoli', 'videogiochi'
    ];
    
    // Query Commerciali: SOLO AZIONI DI ACQUISTO (prezzo, saldi, acquisto, etc.)
    const commercialTerms = [
        // Azioni di acquisto
        'comprare', 'compra', 'compro', 'acquistare', 'acquista', 'ordinare', 'ordina', 'prenotare', 'prenota',
        'buy', 'purchase', 'order', 'book',
        // Prezzi e offerte
        'prezzo', 'prezzi', 'price', 'costo', 'quanto costa',
        'sconto', 'sconti', 'coupon', 'offerta', 'offerte', 'discount', 'sale', 'saldi',
        'economico', 'conveniente', 'cheap', 'sotto', 'euro',
        'black friday', 'cyber monday', 'prime day'
    ];
    
    // Query Navigazionali: navigazione diretta verso destinazione specifica
    const navigationalTerms = [
        'sito ufficiale', 'official site', 'homepage', 'contatti', 'contact',
        'chi siamo', 'about', 'azienda', 'company', 'login', 'accesso', 'account',
        'assistenza', 'supporto', 'support', 'area riservata', 'area clienti',
        'web player', 'dashboard', 'carrello', 'profilo', 'impostazioni',
        'lavora con noi', 'careers'
    ];
    
    queries.forEach(query => {
        const text = query['Query più frequenti'].toLowerCase().trim();
        
        let isInformational = false;
        let isTransactional = false;
        let isCommercial = false;
        let isNavigational = false;
        
        // Controllo termini navigazionali (priorità alta)
        navigationalTerms.forEach(term => {
            if (text.includes(term)) {
                isNavigational = true;
            }
        });
        
        // Controllo termini transazionali
        transactionalTerms.forEach(term => {
            if (text.includes(term)) {
                isTransactional = true;
            }
        });
        
        // Controllo termini commerciali
        commercialTerms.forEach(term => {
            if (text.includes(term)) {
                isCommercial = true;
            }
        });
        
        // Controllo termini informazionali - LOGICA RESTRITTIVA
        // Query che INIZIANO con: chi, cosa, dove, perché, quando
        // OPPURE che contengono "storia"
        const infoStartWords = ['chi ', 'cosa ', 'dove ', 'perché ', 'perche ', 'quando '];
        const startsWithInfoWord = infoStartWords.some(word => text.startsWith(word));
        const containsStoria = text.includes('storia');
        
        if (startsWithInfoWord || containsStoria) {
            isInformational = true;
        }
        
        // Classificazione con priorità (evita sovrapposizioni)
        if (isNavigational) {
            navigational.push(query);
        } else if (isInformational) {
            // Informazionali hanno priorità alta (solo domande specifiche)
            informational.push(query);
        } else if (isCommercial) {
            commercial.push(query);
        } else if (isTransactional) {
            transactional.push(query);
        } else {
            // FALLBACK: Query non classificate vanno in TRANSAZIONALI (ecommerce)
            // Es: "top eleganti da cerimonia", "orecchini elisabetta franchi"
            transactional.push(query);
        }
    });
    
    console.log(`🎯 Query 4 intenti - Informazionali: ${informational.length}, Transazionali: ${transactional.length}, Commerciali: ${commercial.length}, Navigazionali: ${navigational.length}`);
    
    return { informational, transactional, commercial, navigational };
}

function createIntentChart(canvasId, intentType, data, keywordsContainerId) {
    if (typeof Chart === 'undefined') return;
    
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    if (window[canvasId] instanceof Chart) {
        window[canvasId].destroy();
    }
    
    const topQueries = data.slice(0, 8);
    
    window[canvasId] = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: topQueries.map(q => {
                const query = q['Query più frequenti'];
                return query.length > 25 ? query.substring(0, 25) + '...' : query;
            }),
            datasets: [{
                data: topQueries.map(q => q.Clic),
                backgroundColor: [
                    '#4ecdc4', '#ff9a9e', '#a8e6cf', '#ffd93d', 
                    '#95e1d3', '#ff6b6b', '#74b9ff', '#fdcb6e'
                ],
                borderWidth: 2,
                borderColor: '#1a1a1a'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { 
                        color: '#ffffff',
                        font: { size: 9 },
                        generateLabels: function(chart) {
                            const data = chart.data;
                            return data.labels.map((label, i) => ({
                                text: label,
                                fillStyle: data.datasets[0].backgroundColor[i],
                                strokeStyle: data.datasets[0].backgroundColor[i],
                                fontColor: '#ffffff',
                                hidden: false,
                                index: i
                            }));
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            return topQueries[context[0].dataIndex]['Query più frequenti'];
                        },
                        label: function(context) {
                            const query = topQueries[context.dataIndex];
                            return [
                                `Clic: ${query.Clic.toLocaleString()}`,
                                `CTR: ${query.CTR}`,
                                `Posizione: ${query.Posizione}`
                            ];
                        }
                    }
                }
            }
        }
    });
    
    if (keywordsContainerId) {
        const keywordsContainer = document.getElementById(keywordsContainerId);
        if (keywordsContainer && data.length > 0) {
            keywordsContainer.innerHTML = `
                <h5 style="color: #4ecdc4; margin-bottom: 10px; text-align: center;">
                    Top Keywords ${intentType} (${data.length})
                </h5>
                ${data.slice(0, 12).map(query => `
                    <div class="keyword-item">
                        <span class="keyword-term">${query['Query più frequenti']}</span>
                        <div class="keyword-metrics">
                            <span>Clic: ${query.Clic.toLocaleString()}</span>
                            <span>CTR: ${query.CTR}</span>
                            <span>Pos: ${query.Posizione}</span>
                        </div>
                    </div>
                `).join('')}
            `;
        }
    }
}

function initializeBusinessIntelligence() {
    if (!pagesData || pagesData.length === 0) {
        console.warn('⚠️ Dati pagine non disponibili per business intelligence');
        return;
    }
    
    console.log('🏢 Inizializzazione business intelligence...');
    updateCategoryChart();
    updateOpportunities();
}

function updateCategoryChart() {
    if (!pagesData || pagesData.length === 0 || typeof Chart === 'undefined') return;
    
    const categoryMetricSelect = document.getElementById('categoryMetric');
    const excludeFilterSelect = document.getElementById('excludeFilter');
    const metric = categoryMetricSelect ? categoryMetricSelect.value : 'clicks';
    const excludeFilter = excludeFilterSelect ? excludeFilterSelect.value : 'none';
    
    const metricMap = {
        'clicks': 'Clic',
        'impressions': 'Impressioni'
    };
    
    // MODIFICA: Nuova categorizzazione URL basata su struttura
    const categories = categorizeUrlsAdvanced(pagesData);
    
    let categoryData = Object.entries(categories).map(([category, urls]) => ({
        category,
        value: urls.reduce((sum, url) => sum + url[metricMap[metric]], 0)
    }));
    
    if (excludeFilter === 'homepage') {
        categoryData = categoryData.filter(d => d.category !== 'Homepage');
        console.log('📊 Homepage esclusa dal grafico categorie');
    }
    
    categoryData = categoryData.sort((a, b) => b.value - a.value);
    
    const canvas = document.getElementById('categoryChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    if (window.categoryChart instanceof Chart) {
        window.categoryChart.destroy();
    }
    
    window.categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: categoryData.map(d => d.category),
            datasets: [{
                data: categoryData.map(d => d.value),
                backgroundColor: [
                    '#4ecdc4', '#ff9a9e', '#a8e6cf', '#ffd93d', 
                    '#95e1d3', '#ff6b6b', '#74b9ff', '#fdcb6e'
                ],
                borderWidth: 3,
                borderColor: '#1a1a1a'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#ffffff' }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const value = context.parsed;
                            const total = categoryData.reduce((sum, d) => sum + d.value, 0);
                            const percentage = ((value / total) * 100).toFixed(1);
                            return `${context.label}: ${value.toLocaleString()} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

// MODIFICA: URL Clustering SEMPLIFICATO a SOLO 4 CATEGORIE
function categorizeUrlsAdvanced(urls) {
    const categories = {
        'Homepage': [],
        'Categorie': [],
        'Prodotti': [],
        'Editoriali': []
    };
    
    urls.forEach(url => {
        const path = url['Pagine principali'].toLowerCase();
        const pathSegments = path.split('/').filter(p => p.length > 0);
        
        // 1. HOMEPAGE - root, index, home
        if (path === '/' || path === '' || 
            pathSegments.length === 0 ||
            (pathSegments.length === 1 && (pathSegments[0] === '' || pathSegments[0] === 'it' || pathSegments[0] === 'en')) ||
            path.match(/\/(index|home)(\.html?|\.php)?$/i) ||
            path.match(/^\/(it|en|fr|de|es)?\/?$/)) {
            categories['Homepage'].push(url);
        }
        // 2. CATEGORIE - pattern universali per categorie
        else if (path.includes('/collection') || path.includes('/categor') || 
                 path.includes('/category') || path.match(/\/[a-z-]+\/[a-z-]+\.html?$/)) {
            categories['Categorie'].push(url);
        }
        // 3. PRODOTTI - URL lunghe che finiscono con numero.html
        else if (path.match(/\d+\.html?$/) || path.includes('/product') || 
                 path.includes('/prodott') || path.includes('/p/')) {
            categories['Prodotti'].push(url);
        }
        // 4. EDITORIALI - /pages/ oppure NON finiscono con .html
        else if (path.includes('/page') || path.includes('/blog') || 
                 path.includes('/articol') || !path.match(/\.html?$/)) {
            categories['Editoriali'].push(url);
        }
        // Default: se non rientra, metti in editoriali
        else {
            categories['Editoriali'].push(url);
        }
    });
    
    return categories;
}

function updateOpportunities() {
    if (!queriesData || queriesData.length === 0) return;
    
    const opportunityBrandFilterSelect = document.getElementById('opportunityBrandFilter');
    const minImpressionsInput = document.getElementById('minImpressions');
    const maxCTRInput = document.getElementById('maxCTR');
    
    const brandFilter = opportunityBrandFilterSelect ? opportunityBrandFilterSelect.value : 'all';
    const minImpressions = minImpressionsInput ? parseInt(minImpressionsInput.value) || 0 : 1000;
    const maxCTR = maxCTRInput ? parseFloat(maxCTRInput.value) || 100 : 3;
    
    let filteredQueries = [...queriesData];
    
    if (brandFilter === 'non-brand' && brandKeyword) {
        filteredQueries = filteredQueries.filter(q => 
            !q['Query più frequenti'].toLowerCase().includes(brandKeyword)
        );
        console.log(`💡 Opportunità NON-BRAND: ${filteredQueries.length} query senza "${brandKeyword}"`);
    }
    
    const opportunities = filteredQueries
        .filter(q => q.Impressioni >= minImpressions && parseFloat(q.CTR.toString().replace('%', '')) <= maxCTR)
        .sort((a, b) => b.Impressioni - a.Impressioni)
        .slice(0, 15);
    
    const container = document.getElementById('opportunitiesContainer');
    if (container) {
        container.innerHTML = opportunities.map((opp, index) => {
            const currentCTR = parseFloat(opp.CTR.toString().replace('%', ''));
            const position = parseFloat(opp.Posizione) || 50;
            const impressions = opp.Impressioni;
            const currentClicks = opp.Clic;
            
            const targetCTR = calculateRealisticTargetCTR(position, currentCTR, impressions);
            
            const potentialClicks = Math.round((impressions * targetCTR / 100)) - currentClicks;
            const improvement = currentCTR > 0 ? ((targetCTR - currentCTR) / currentCTR * 100) : 100;
            
            return `
                <div class="opportunity-card">
                    <div class="opportunity-header">
                        <div class="opportunity-icon">💎</div>
                        <div class="opportunity-query">${opp['Query più frequenti']}</div>
                    </div>
                    
                    <div class="opportunity-metrics">
                        <div class="metric-item">
                            <div class="metric-value">${opp.Impressioni.toLocaleString()}</div>
                            <div class="metric-label">Impressioni</div>
                        </div>
                        <div class="metric-item">
                            <div class="metric-value">${opp.Clic.toLocaleString()}</div>
                            <div class="metric-label">Clic</div>
                        </div>
                        <div class="metric-item">
                            <div class="metric-value">${currentCTR.toFixed(2)}%</div>
                            <div class="metric-label">CTR</div>
                        </div>
                        <div class="metric-item">
                            <div class="metric-value">${opp.Posizione}</div>
                            <div class="metric-label">Posizione</div>
                        </div>
                    </div>
                    
                    <div class="opportunity-potential">
                        <div class="potential-label">🚀 CTR Target Realistico ${targetCTR.toFixed(1)}% (+${improvement.toFixed(0)}%)</div>
                        <div class="potential-value">+${potentialClicks > 0 ? potentialClicks.toLocaleString() : 0} clic aggiuntivi</div>
                    </div>
                </div>
            `;
        }).join('');
    }
}

function calculateRealisticTargetCTR(position, currentCTR, impressions) {
    const avgCTRByPosition = {
        1: 27.6, 2: 15.8, 3: 11.2, 4: 8.7, 5: 6.8,
        6: 5.3, 7: 4.2, 8: 3.4, 9: 2.8, 10: 2.3
    };
    
    const expectedCTR = position <= 10 ? avgCTRByPosition[Math.ceil(position)] : Math.max(1.0, 3.0 - (position - 10) * 0.1);
    
    if (currentCTR >= expectedCTR * 0.8) {
        return Math.min(currentCTR * 1.15, expectedCTR * 1.1);
    }
    
    if (currentCTR < expectedCTR * 0.3) {
        return Math.min(expectedCTR * 0.7, currentCTR * 2.5);
    }
    
    const targetPercentage = impressions > 10000 ? 0.75 : 0.85;
    return Math.max(currentCTR * 1.2, expectedCTR * targetPercentage);
}
