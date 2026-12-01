/**
 * Downsampling utilities to optimize Recharts rendering for datasets > 1,500 points.
 */

export function downsampleTimeSeries(data, maxPoints = 1200) {
  if (!data || data.length <= maxPoints) {
    return data;
  }

  const step = Math.ceil(data.length / maxPoints);
  const result = [];

  for (let i = 0; i < data.length; i += step) {
    // Always include the current step sample
    result.push(data[i]);
  }

  // Ensure the very last point is included for accurate end values
  const lastPoint = data[data.length - 1];
  if (result[result.length - 1] !== lastPoint) {
    result.push(lastPoint);
  }

  return result;
}
