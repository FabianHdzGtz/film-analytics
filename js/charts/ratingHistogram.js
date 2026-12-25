import { getGenreData } from "../data.js";

export function drawRatingHistogram(diary, topGenres) {

    const ratings = d3.range(0.5, 5.5, 0.5);

    const allCounts = d3.rollup(
        diary,
        group => group.length,
        d => d.rating
    );

    const allBins = ratings.map(rating => ({
        rating: rating,
        count: allCounts.get(rating) ?? 0
    }));


    const width = 800;
    const height = 200;

    const margin = {
        top: 10,
        right: 30,
        bottom: 35,
        left: 30
    };

    const svg = d3.select("#rating-histogram")
        .append("svg")
        .attr("width", width)
        .attr("height", height);


    const x = d3.scaleLinear()
        .domain([0.25, 5.25])
        .range([margin.left, width - margin.right]);

    const y = d3.scaleLinear()
        .domain([0, d3.max(allBins, d => d.count) * 1.3])
        .range([height - margin.bottom, margin.top]);

    const barWidth = (x(1.0) - x(0.5)) * 0.85;


    const allBarLayer = svg.append("g");

    const allBars = allBarLayer.selectAll("rect")
        .data(allBins)
        .join("rect")
        .attr("x", d => x(d.rating) - barWidth / 2)
        .attr("y", d => y(d.count))
        .attr("width", barWidth)
        .attr("height", d => y(0) - y(d.count))
        .attr("fill", "var(--genre-all-films)")
        .attr("fill-opacity", 0.25);


    const genreBarLayer = svg.append("g");

    const meanLayer = svg.append("g");
    
    function updateHistogram(genre) {

        const { selectedViewings } = getGenreData(
            diary, topGenres, genre
        );

        const genreCounts = d3.rollup(
            selectedViewings,
            group => group.length,
            d => d.rating
        );

        const genreBins = ratings.map(rating => ({
            rating: rating,
            count: genreCounts.get(rating) ?? 0
        }));

        genreBarLayer.selectAll("rect")
            .data(genreBins, d => d.rating)
            .join("rect")
            .attr("x", d => x(d.rating) - barWidth / 2)
            .attr("y", d => y(d.count))
            .attr("width", barWidth)
            .attr("height", d => y(0) - y(d.count))
            .attr("fill", `var(--genre-${genre.toLowerCase()})`)
            .attr("fill-opacity", 0.85);


        const meanGenre = d3.mean(selectedViewings, d => d.rating);

        meanLayer.selectAll("line")
            .data([meanGenre])
            .join("line")
            .attr("x1", d => x(d))
            .attr("x2", d => x(d))
            .attr("y1", margin.top)
            .attr("y2", height - margin.bottom)
            .attr("stroke", `var(--genre-${genre.toLowerCase()})`)
            .attr("stroke-width", 1.5)
            .attr("stroke-dasharray", "6 4");
    }


    



    console.log(allCounts);

    console.table(allBins);

    updateHistogram(topGenres[0]);

    return { updateHistogram };
}