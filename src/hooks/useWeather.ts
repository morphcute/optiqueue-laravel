import { useState, useEffect } from 'react';

interface WeatherData {
  temperature: number;
  locationName: string;
  loading: boolean;
  error: boolean;
}

export function useWeather() {
  const [weather, setWeather] = useState<WeatherData>({
    temperature: 0,
    locationName: '',
    loading: true,
    error: false,
  });

  useEffect(() => {
    const fetchWeather = async (lat: number, lon: number, locationName?: string) => {
      try {
        const [weatherRes, locationRes] = await Promise.all([
          fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m&timezone=Asia%2FManila`
          ),
          // Use BigDataCloud's free reverse geocoding API if name not provided
          !locationName 
            ? fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`)
            : Promise.resolve(null)
        ]);
        
        if (!weatherRes.ok) throw new Error('Weather fetch failed');

        const weatherData = await weatherRes.json();
        let detectedLocation = locationName || 'Candelaria';

        if (locationRes) {
          const locationData = await locationRes.json();
          // Prioritize city, then locality, then principal subdivision
          detectedLocation = locationData.city || locationData.locality || locationData.principalSubdivision || 'Unknown Location';
          
          // Clean up "City" suffix if present to save space
          detectedLocation = detectedLocation.replace(' City', '');
        }
        
        setWeather({
          temperature: Math.round(weatherData.current.temperature_2m),
          locationName: detectedLocation,
          loading: false,
          error: false,
        });
      } catch (err) {
        console.error('Error fetching weather:', err);
        setWeather(prev => ({ ...prev, loading: false, error: true }));
      }
    };

    const getLocationAndFetch = () => {
      if (!navigator.geolocation) {
        console.warn('Geolocation not supported, using fallback');
        fetchWeather(13.93, 121.42, 'Candelaria'); // Fallback
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeather(position.coords.latitude, position.coords.longitude);
        },
        (error) => {
          console.warn('Geolocation denied or error:', error);
          fetchWeather(13.93, 121.42, 'Candelaria'); // Fallback
        }
      );
    };

    getLocationAndFetch();
    
    // Refresh every 15 minutes
    const interval = setInterval(getLocationAndFetch, 15 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  return weather;
}
