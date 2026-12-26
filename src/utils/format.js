export function formatDate(dateString) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${dateString}T12:00:00`))
}

export function filterItems(itemList, { query = '', status = 'all', category = 'All items', location = '' } = {}) {
  const normalizedQuery = query.trim().toLowerCase()
  const normalizedLocation = location.trim().toLowerCase()

  return itemList.filter((item) => {
    const matchesQuery =
      !normalizedQuery ||
      [item.title, item.description, item.category, item.location, item.color, item.brand]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery)
    const matchesStatus = status === 'all' || item.status === status
    const matchesCategory = category === 'All items' || item.category === category
    const matchesLocation =
      !normalizedLocation || item.location.toLowerCase().includes(normalizedLocation)
    return matchesQuery && matchesStatus && matchesCategory && matchesLocation
  })
}
