async function main() {

    const parseDate = d3.timeParse("%Y-%m-%d");

    const diary = await d3.csv("./data/diary.csv", d => ({
        tmdb_id: Number(d.tmdb_id),
        watched_date: parseDate(d.watched_date),
        rating: Number(d.rating)
    }));


    const data2026 = diary.filter(d =>
    d.watched_date.getUTCFullYear() === 2026
  
	);

	const counts = d3.rollups(
    data2026,
    group => group.length,
    d => d.watched_date,
    d => d.rating
	);


	const points = counts.flatMap(([date, ratings]) =>
	    ratings.map(([rating, count]) => ({
	        watched_date: date,
	        rating: rating,
	        count: count
	    }))
	);

	const radius = count => 4 * Math.sqrt(count);




    const width = 1000;
	const height = 300;

	const margin = {
    top: 20,
    right: 30,
    bottom: 40,
    left: 40
	};

	const svg = d3.select("#chart")
    .append("svg")
    .attr("width", width)
    .attr("height", height);


    const x = d3.scaleUtc()
    .domain([
        new Date(Date.UTC(2025, 11, 25)),
        new Date(Date.UTC(2027, 0, 1))
    ])
    .range([margin.left, width - margin.right]);

	const y = d3.scaleLinear()
    .domain([0.25, 5.25])
    .range([height - margin.bottom, margin.top]);


    const xAxis = d3.axisBottom(x)
	    .ticks(d3.timeMonth.every(1))
	    .tickFormat(d3.timeFormat("%b"));

	const yAxis = d3.axisLeft(y)
	    .tickValues(d3.range(0.5, 5.5, 0.5))
	    .tickFormat(d3.format(".1f"));


    svg.selectAll("circle")
    .data(points)
    .join("circle")
    .attr("cx", d => x(d.watched_date))
    .attr("cy", d => y(d.rating))
    .attr("r", d => radius(d.count))
    .attr("fill", "#019DCE");




	svg.append("g")
	    .attr("transform", `translate(0, ${height - margin.bottom})`)
	    .call(xAxis);

	svg.append("g")
	    .attr("transform", `translate(${margin.left}, 0)`)
	    .call(yAxis);



}
main();