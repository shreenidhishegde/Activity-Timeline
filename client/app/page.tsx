'use client';

import { useState, useEffect, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';


// Helper function to calculate time gaps between consecutive events
function getTimeGap(previousTimestamp: string, currentTimestamp: string): string {
  const prev = new Date(previousTimestamp);
  const curr = new Date(currentTimestamp);
  const diffMs = curr.getTime() - prev.getTime();
  
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffSeconds = Math.floor(diffMs / 1000);
  
  if (diffDays > 0) {
    return `${diffDays} day${diffDays > 1 ? 's' : ''} gap`;
  } else if (diffHours > 0) {
    return `${diffHours} hour${diffHours > 1 ? 's' : ''} gap`;
  } else if (diffMinutes > 0) {
    return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} gap`;
  } else if (diffSeconds > 0) {
    return `${diffSeconds} second${diffSeconds > 1 ? 's' : ''} gap`;
  } else {
    return 'Same time';
  }
}

// Minimap Component
function MinimapChart({ timelineData, activeRegion, onDateClick }: any) {
  return (
    <div className="h-64">
      {timelineData.length > 0 ? (
        <div className="h-full">
          <div className="text-sm text-gray-600 mb-2">
            <span className="text-blue-600 font-medium">Click on the chart to navigate to that date</span>
          </div>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart 
              data={timelineData} 
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              onClick={onDateClick}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="date" 
                tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                stroke="#374151"
                tick={{ fill: '#374151', fontSize: 12 }}
              />
              <YAxis 
                stroke="#374151"
                tick={{ fill: '#374151', fontSize: 12 }}
              />
              <Tooltip 
                labelFormatter={(value) => new Date(value).toLocaleDateString()}
                formatter={(value, name) => [value, 'Activities']}
                contentStyle={{
                  backgroundColor: '#1f2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)',
                  color: '#ffffff'
                }}
                labelStyle={{
                  color: '#ffffff',
                  fontWeight: 'bold'
                }}
                itemStyle={{
                  color: '#ffffff'
                }}
              />
              <Line 
                type="monotone" 
                dataKey="count" 
                stroke="#3b82f6" 
                strokeWidth={3}
                dot={{ 
                  fill: '#3b82f6', 
                  strokeWidth: 2, 
                  r: 5,
                  onClick: onDateClick,
                  style: { cursor: 'pointer' }
                }}
                activeDot={{ r: 7, stroke: '#3b82f6', strokeWidth: 2 }}
              />
              
              
              {/* Active region indicators - BLUE vertical bars */}
              {activeRegion && (
                <>
                  <ReferenceLine
                    x={activeRegion.start}
                    stroke="#3b82f6"
                    strokeWidth={4}
                    strokeDasharray="0"
                  />
                  <ReferenceLine
                    x={activeRegion.end}
                    stroke="#3b82f6"
                    strokeWidth={4}
                    strokeDasharray="0"
                  />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-full flex items-center justify-center text-gray-500">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p>Loading chart data...</p>
          </div>
        </div>
      )}
    </div>
  );
}

// Activity Table Component with Infinite Scroll
function ActivityTable() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [allEvents, setAllEvents] = useState<any[]>([]);
  const [timelineData, setTimelineData] = useState<any[]>([]);
  const [activeRegion, setActiveRegion] = useState<any>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  const fetchEvents = async (page = 1) => {
    try {
      const response = await fetch(`http://localhost:8000/api/events/random/?page=${page}&page_size=50`);
      const data = await response.json();
      
      if (page === 1) {
        setAllEvents(data.events || []);
        setEvents(data.events || []);
      } else {
        const newEvents = [...allEvents, ...(data.events || [])];
        setAllEvents(newEvents);
        setEvents(newEvents);
      }
      
      setHasMore(data.pagination?.has_next || false);
      setLoading(false);
    } catch (err) {
      setLoading(false);
    }
  };


  useEffect(() => {
    fetchEvents(1);
    // Chart data will be created from table events
  }, []);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    
    // Update active region based on visible rows
    updateActiveRegion();
    
    if (scrollTop + clientHeight >= scrollHeight - 100 && hasMore && !loading) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const updateActiveRegion = () => {
    if (events.length === 0) return;
    
    // Calculate which rows are actually visible in the table
    const tableContainer = tableRef.current;
    if (!tableContainer) return;
    
    const containerHeight = tableContainer.clientHeight;
    const scrollTop = tableContainer.scrollTop;
    const headerHeight = 60; // Header height
    const rowHeight = 80; // Row height (matches scroll calculation)
    
    const startIndex = Math.floor((scrollTop - headerHeight) / rowHeight);
    const endIndex = Math.min(
      startIndex + Math.ceil((containerHeight - headerHeight) / rowHeight),
      events.length
    );
    
    const visibleEvents = events.slice(startIndex, endIndex);
    
    if (visibleEvents.length > 0) {
      const dates = visibleEvents.map(event => event.timestamp).sort();
      // Convert to date strings to match chart data format
      const activeRegionData = {
        start: new Date(dates[0]).toISOString().split('T')[0], // Convert to YYYY-MM-DD
        end: new Date(dates[dates.length - 1]).toISOString().split('T')[0]
      };
      
      setActiveRegion(activeRegionData);
    }
  };

  const handleChartClick = (data: any) => {
    if (data && data.activeLabel) {
      const clickedDate = data.activeLabel;
      const clickedDateObj = new Date(clickedDate);
      
      let closestEvent = null;
      let smallestDiff = Infinity;
      
      events.forEach(event => {
        const eventDate = new Date(event.timestamp);
        const diff = Math.abs(clickedDateObj.getTime() - eventDate.getTime());
        
        if (diff < smallestDiff) {
          smallestDiff = diff;
          closestEvent = event;
        }
      });
      
      if (closestEvent && tableRef.current) {
        const eventIndex = events.findIndex(e => e.id === closestEvent.id);
        const headerHeight = 60;
        const rowHeight = 80;
        const scrollPosition = headerHeight + (eventIndex * rowHeight);
        
        tableRef.current.scrollTo({
          top: scrollPosition,
          behavior: 'smooth'
        });
        
        setTimeout(() => {
          updateActiveRegion();
        }, 500);
      }
    }
  };

  useEffect(() => {
    if (currentPage > 1) {
      fetchEvents(currentPage);
    }
  }, [currentPage]);

  // Update active region when events change
  useEffect(() => {
    if (events.length > 0) {
      updateActiveRegion();
    }
  }, [events]);

  // Create chart data from table events (same data source)
  useEffect(() => {
    if (events.length > 0) {
      // Group events by date and count them
      const dailyCounts: { [key: string]: number } = {};
      
      events.forEach(event => {
        const date = new Date(event.timestamp).toISOString().split('T')[0];
        dailyCounts[date] = (dailyCounts[date] || 0) + 1;
      });
      
      // Convert to chart data format
      const chartData = Object.entries(dailyCounts)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      
      setTimelineData(chartData);
    }
  }, [events]);


  // Set initial active region when component first loads
  useEffect(() => {
    if (events.length > 0 && !activeRegion) {
      // Set initial active region to first few events
      const initialEvents = events.slice(0, 5); // First 5 events
      const dates = initialEvents.map(event => event.timestamp).sort();
      const initialActiveRegion = {
        start: new Date(dates[0]).toISOString().split('T')[0], // Convert to YYYY-MM-DD
        end: new Date(dates[dates.length - 1]).toISOString().split('T')[0]
      };
      setActiveRegion(initialActiveRegion);
    }
  }, [events]);

  // Update active region when scrolling
  useEffect(() => {
    const tableContainer = tableRef.current;
    if (tableContainer) {
      const handleScroll = () => {
        updateActiveRegion();
      };
      
      tableContainer.addEventListener('scroll', handleScroll);
      return () => tableContainer.removeEventListener('scroll', handleScroll);
    }
  }, [events]);

  if (loading) return <div>Loading activities...</div>;

  return (
    <div className="w-full max-w-6xl">
      {/* Timeline Chart Section */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg shadow-lg border border-blue-200 mb-12">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-4 rounded-t-lg">
          <h2 className="text-xl font-bold flex items-center">
            <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Activity Timeline Overview
          </h2>
          <p className="text-blue-100 text-sm mt-1">Interactive timeline showing daily activity patterns and key touchpoints</p>
        </div>
        <div className="p-6">
        <MinimapChart 
          timelineData={timelineData}
          activeRegion={activeRegion}
          onDateClick={handleChartClick}
        />
        </div>
      </div>
      
      {/* Activity Timeline Table Section */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg shadow-lg border border-green-200">
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-4 rounded-t-lg">
          <h2 className="text-xl font-bold flex items-center">
            <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
            </svg>
            Activity Timeline Table
          </h2>
          <p className="text-green-100 text-sm mt-1">Detailed view of all activity events with infinite scroll</p>
        </div>
        <div className="bg-white rounded-b-lg overflow-hidden">
          <div className="overflow-x-auto h-96 overflow-y-auto" onScroll={handleScroll} ref={tableRef}>
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200">
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      Date
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200">
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      Activity
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200">
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                      </svg>
                      People
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200">
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4V2a1 1 0 011-1h8a1 1 0 011 1v2m0 0V1a1 1 0 011-1h2a1 1 0 011 1v18a1 1 0 01-1 1H4a1 1 0 01-1-1V1a1 1 0 011-1h2a1 1 0 011 1v3m0 0h8m-8 0v16h8V4" />
                      </svg>
                      Channel
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200">
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Status
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      Teams
                    </div>
                  </th>
                </tr>
              </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {events.map((event: any, index: number) => (
                <tr key={event.id} className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-colors duration-200 border-l-4 border-transparent hover:border-blue-400">
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex flex-col">
                      <div className="font-semibold text-gray-900">
                        {new Date(event.timestamp).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(event.timestamp).toLocaleTimeString()}
                      </div>
                      {index > 0 && (() => {
                        // Sort events by timestamp to get proper chronological order
                        const sortedEvents = [...events].sort((a, b) => 
                          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
                        );
                        const currentEventIndex = sortedEvents.findIndex(e => e.id === event.id);
                        const previousEvent = currentEventIndex > 0 ? sortedEvents[currentEventIndex - 1] : null;
                        
                        if (previousEvent) {
                          const gap = getTimeGap(previousEvent.timestamp, event.timestamp);
                          // Only show gap if it's not "Same time" and not same day
                          const isSameDay = new Date(previousEvent.timestamp).toDateString() === new Date(event.timestamp).toDateString();
                          if (gap !== 'Same time' && !isSameDay) {
                            return (
                              <div className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full mt-1 inline-block">
                                {gap}
                              </div>
                            );
                          }
                        }
                        return null;
                      })()}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                    <div className="truncate font-medium">
                      {event.activity}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <div className="space-y-1">
                      {event.people?.map((person: any) => (
                        <div 
                          key={person.id} 
                          className="text-blue-600 hover:text-blue-800 cursor-pointer font-medium hover:underline transition-colors duration-200 relative group" 
                        >
                          {person.name}
                          <div className="absolute bottom-full left-0 mb-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-10">
                            {person.email}
                          </div>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                      {event.channel}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      event.status === 'completed' ? 'bg-green-100 text-green-800' :
                      event.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      event.status === 'failed' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {event.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div className="flex flex-wrap gap-1">
                      {event.teams?.map((team: string, teamIndex: number) => (
                        <span key={teamIndex} className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-indigo-100 text-indigo-800">
                          {team}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {/* Loading indicator */}
          {loading && (
            <div className="px-6 py-4 text-center text-gray-500">
              Loading more events...
            </div>
          )}
        </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto py-8 px-4">
        <ActivityTable />
      </div>
    </div>
  );
}