# 🪞 Emotional Mirror

> "A calm psychological mirror for your mind."

Emotional Mirror is a personal behavior intelligence application designed to help you observe your emotional patterns, behavioral transitions, and psychological state without judgment. It functions purely as an honest reflection of your patterns rather than a traditional productivity tracker.

## 🌟 Key Features

- **Intuitive Logging Interface**: Quickly log your emotional state into four primary groups (Inner Happiness, Body Pleasure, Inner Sadness, Physical Discomfort) and provide reasoning.
- **Daily Timeline**: View a chronological history of your emotional journey and entries.
- **Visual Analytics Dashboard**: Utilize interactive pie charts and transition matrices to identify emotional distributions and patterns (e.g., *Escape vs. Growth vs. Maintenance*).
- **Trigger Detection & AI Observer**: Receive neutral, AI-generated reflections on what triggers certain feelings and behavioral loops.
- **Guided Journaling**: Write personal reflections using intentional prompts designed to dig beneath surface-level emotions.
- **Weekly Reporting**: Access easily digestible summaries of your intelligence data over time.

## 🚀 Getting Started

This application is built as a static site, meaning it runs entirely in your web browser with no complex backend setup required.

1. Clone the repository to your local machine:
   ```bash
   git clone https://github.com/neelam-ai/emotional_mirror.git
   ```
2. Navigate to the project directory:
   ```bash
   cd emotional_mirror
   ```
3. Open `index.html` in your preferred web browser. That's it!

*(Optional)* If you prefer to run it via a local development server, you can use Python's built-in HTTP server:
```bash
python3 -m http.server 8080
```
Then visit `http://localhost:8080` in your browser.

## 🛠️ Technology Stack

- **HTML5 & Vanilla CSS**: powers the clean, component-driven UI.
- **Vanilla JavaScript**: Handles state management, UI switching, and core logic without heavy frameworks.
- **[Chart.js](https://www.chartjs.org/)**: Renders dynamic, visually rich data analytics.

## 📂 File Structure

- `index.html`: The main entry point containing the application shell and all screens.
- `css/style.css`: Unified aesthetic and layout classes.
- `js/app.js`: Main logic for navigation, DOM manipulation, and handling user inputs.
- `js/ai.js`: "Observer" logic for analyzing data and generating text-based psychological reflections.
- `js/charts.js`: Configurations and instances for the Chart.js visual panels.
- `js/data.js`: Manages mock data and local storage logic.
