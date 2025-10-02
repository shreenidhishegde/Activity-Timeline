# Activity Timeline Dashboard

A full-stack web application built with Django and Next.js that displays an interactive activity timeline with infinite scroll and real-time navigation.

## 🚀 Features

### Activity Timeline Table
- **Infinite scroll** with pagination for large datasets
- **Date column** with relative time indicators (e.g., "5 day gap" between consecutive events)
- **People involved** with email tooltips on hover
- **Channel, Status, Teams** columns with color-coded badges
- **Responsive design** with professional styling

### Interactive Navigation Minimap
- **Line chart** showing daily activity counts over time
- **Blue vertical bars** indicating the active region (currently visible table rows)
- **Click-to-navigate** functionality - click chart dates to scroll table to that date
- **Real-time sync** - active region updates as you scroll the table

## 🏗️ Architecture

### Backend (Django)
- **REST API** with pagination and filtering
- **Models**: `ActivityEvent` and `Person` with proper relationships
- **Management commands** for data ingestion from JSONL files
- **CORS enabled** for frontend communication

### Frontend (Next.js + React)
- **Client-side rendering** with React hooks
- **Recharts** for interactive data visualization
- **Tailwind CSS** for modern, responsive styling
- **Real-time state management** for chart-table synchronization

## 📊 Data Flow

```
Django Database → Events API → Table Events → Chart Data
```

1. **Single data source**: Both chart and table use the same events data
2. **Chart generation**: Chart data is created from table events in the frontend
3. **Perfect synchronization**: Chart and table always show the same date range
4. **Efficient navigation**: Click chart dates to jump to matching table events

## 🛠️ Setup Instructions

### Backend Setup
```bash
cd server
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py ingest_persons data/persons.jsonl
python manage.py ingest_activityevents data/account_31crr1tcp2bmcv1fk6pcm0k6ag.jsonl
python manage.py runserver
```

### Frontend Setup
```bash
cd client
npm install
npm run dev
```

Visit `http://localhost:3000` to see the dashboard.

## 🎯 Implementation Approach

### Core Requirements Fulfilled
- ✅ **Activity Timeline Table** with infinite scroll and all required columns
- ✅ **Interactive Navigation Minimap** with line chart and active region indicators
- ✅ **Click-to-navigate** functionality between chart and table
- ✅ **Real-time sync** with active region updates
- ✅ **Relative time indicators** showing gaps between consecutive events
- ✅ **People with email tooltips** on hover

### Key Technical Decisions

#### 1. **Single Data Source Strategy**
- **Decision**: Use table events to generate chart data instead of separate timeline API
- **Rationale**: Ensures perfect synchronization between chart and table
- **Trade-off**: Slightly more frontend processing vs. guaranteed data consistency

#### 2. **Real-time Active Region Calculation**
- **Decision**: Calculate visible rows based on scroll position and row height
- **Implementation**: `Math.floor((scrollTop - headerHeight) / rowHeight)`
- **Benefit**: Accurate representation of what's actually visible to the user

#### 3. **Chronological Gap Calculation**
- **Decision**: Sort events by timestamp before calculating gaps
- **Rationale**: Gaps should represent actual time flow, not array order
- **Result**: Meaningful "5 day gap" indicators between consecutive events

#### 4. **Simplified Chart Features**
- **Decision**: Remove complex first touchpoint markers initially
- **Rationale**: Focus on core functionality first, add advanced features later
- **Benefit**: Cleaner, more maintainable code

## 📋 TODOs & Future Improvements

### High Priority
- [ ] **First touchpoint markers** - Add circular markers for first touchpoint per person
- [ ] **Performance optimization** - Virtual scrolling for very large datasets
- [ ] **Date range filtering** - Allow users to filter by date range
- [ ] **Export functionality** - CSV/PDF export of filtered data

### Medium Priority
- [ ] **Advanced search** - Search by person, activity, or channel
- [ ] **Bulk operations** - Select and perform actions on multiple events
- [ ] **Real-time updates** - WebSocket integration for live data
- [ ] **Mobile optimization** - Better responsive design for mobile devices

### Low Priority
- [ ] **Theme customization** - Dark/light mode toggle
- [ ] **Chart customization** - Different chart types and configurations
- [ ] **Analytics dashboard** - Summary statistics and insights
- [ ] **User authentication** - Multi-user support with permissions

## 🔧 Technical Stack

- **Backend**: Django 4.x, Python 3.x, SQLite
- **Frontend**: Next.js 15, React 18, TypeScript
- **Charts**: Recharts
- **Styling**: Tailwind CSS
- **Data**: JSONL files with activity events and person data

## 📝 API Endpoints

- `GET /api/events/random/` - Paginated activity events
- `GET /api/timeline/` - Timeline data for chart (optional)
- `GET /api/people/random/` - Random person records (testing)

## 🎨 UI/UX Features

- **Professional gradients** - Blue theme for chart, green theme for table
- **Color-coded badges** - Status, channel, and team indicators
- **Smooth animations** - Hover effects and transitions
- **Responsive design** - Works on desktop and mobile
- **Accessibility** - Proper ARIA labels and keyboard navigation

## 🚀 Performance Considerations

- **Efficient pagination** - Load data in chunks to prevent memory issues
- **Optimized re-renders** - Proper React hooks usage and state management
- **Chart performance** - Recharts handles large datasets efficiently
- **Scroll optimization** - Debounced scroll events for smooth performance

---

**Built with ❤️ using Django and Next.js**
