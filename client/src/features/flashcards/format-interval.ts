/** Seconds → short Vietnamese duration for the rating buttons: "1 phút", "10 phút", "3 ngày", "2,5 tháng". */
export function formatInterval(seconds: number): string {
  const minutes = seconds / 60
  if (minutes < 1) return '< 1 phút'
  if (minutes < 60) return `${Math.round(minutes)} phút`
  const hours = minutes / 60
  if (hours < 24) return `${Math.round(hours)} giờ`
  const days = hours / 24
  if (days < 30) return `${Math.round(days)} ngày`
  const one = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 })
  if (days < 365) return `${one(days / 30)} tháng`
  return `${one(days / 365)} năm`
}
