const regions = ['North', 'South', 'East', 'West']
const owners = ['Mina Patel', 'Jordan Kim', 'Avery Brooks', 'Riley Chen', 'Sam Okafor', 'Taylor Singh']
const services = ['Transit', 'Water', 'Energy', 'Permits', 'Housing', 'Public health']
const priorities = ['Routine', 'Elevated', 'Urgent']

export const records = Array.from({ length: 120 }, (_, index) => {
	const number = index + 1
	return {
		id: `CASE-${String(number).padStart(3, '0')}`,
		region: regions[index % regions.length],
		owner: owners[(index * 5 + 2) % owners.length],
		service: services[(index * 3 + 1) % services.length],
		priority: priorities[(index * 7 + 1) % priorities.length],
		openTasks: (index * 11) % 18 + 1
	}
})
