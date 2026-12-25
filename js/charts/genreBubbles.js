
import { createTooltip } from "../components/tooltip.js";
import { getGenreData } from "../data.js";

export function drawGenreBubbles(diary) {



    const genreViewings = diary.flatMap(d =>
        d.genres.map(genre => ({
            genre: genre,
            rating: d.rating
        }))
    );

    const groups = d3.flatGroup(
        genreViewings,
        d => d.genre
    );

    const genreStats = groups.map(([genre, group]) => ({
        genre: genre,
        count: group.length,
        meanRating: d3.mean(group, d => d.rating)
    }));

    
    const overallMean = d3.mean(diary, d => d.rating);


    const topGenres = [...genreStats]
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)
        .map(d => d.genre);

    console.log(topGenres);


    let selectedGenre = topGenres[0];


    

    
    const width = 800;
    const height = 300;

    const meanLineBottom = height + 40;

    const margin = {
        top: 40,
        right: 30,
        bottom: 35,
        left: 30
    };

    const svg = d3.select("#genre-bubbles")
        .append("svg")
        .attr("width", width)
        .attr("height", height);

    const connectorHeight = 40;

const connector = d3.select("#genre-connector")
    .append("svg")
    .attr("width", width)
    .attr("height", connectorHeight);


const guides = svg.append("g");
const bubbleLayer = svg.append("g");
const axisLayer = svg.append("g");
const hitLayer = svg.append("g");

const tooltip = createTooltip();


function updateGenre(genre) {

    selectedGenre = genre;

    const { bubbles } = getGenreData(
        diary,
        topGenres,
        selectedGenre
    );

    const meanGenre = bubbles.find(d =>
    d.genre === "All"
    ).meanRating;


const position = (meanGenre - histDomain[0]) /
                 (histDomain[1] - histDomain[0]);

const xmin = meanGenre - position * ratingSpan;
const xmax = xmin + ratingSpan;


const x = d3.scaleLinear()
    .domain([xmin, xmax])
    .range([margin.left, width - margin.right]);




const circles = bubbleLayer.selectAll("circle")
    .data(bubbles, d => d.genre)
    .join(enter => enter.append("circle")
    .attr("cx", d => x(d.meanRating))
    .attr("r", 0)
    )
    .attr("cy", centerY)
    .attr("fill", d => {
        if (d.genre === "All films") return "var(--genre-all-films)";

        const genre = d.genre === "All" ? selectedGenre : d.genre;

        return `var(--genre-${genre.toLowerCase()})`;
    })
    .attr("fill-opacity", d => {
        if (d.genre === "All films") return 0.2;
        if (d.genre === "All") return 0.35;

        return 1;
    });


    
const hitCircles = hitLayer.selectAll("circle")
    .data(bubbles, d => d.genre)
    .join(enter => enter.append("circle")
        .attr("cx", d => x(d.meanRating))
        .attr("r", 0)
    )
    .attr("cy", centerY)
    .attr("fill", "transparent")
    .style("pointer-events", "all");


    hitCircles
    .on("mouseenter", (event, d) => {

        const text = `${d.label}\nFilms: ${d.count}\nMean rating: ${d.meanRating.toFixed(2)}`;

        tooltip.move(event);
        tooltip.show(text);

        circles
        .filter(b => b.genre === d.genre)
        .raise();
    })
    .on("mousemove", (event, d) => {
        tooltip.move(event);
    })
    .on("mouseleave", (event, d) => {
        tooltip.hide();
        circles.order();
    });


const animation = d3.transition()
    .duration(500);

circles.transition(animation)
    .attr("cx", d => x(d.meanRating))
    .attr("r", d => radius(d.count));

hitCircles.transition(animation)
    .attr("cx", d => x(d.meanRating))
    .attr("r", d => radius(d.count));


const step = 0.2;

const offsets = d3.range(
    Math.ceil((xmin - meanGenre) / step),
    Math.floor((xmax - meanGenre) / step) + 1
);

const ticks = offsets.map(i => meanGenre + i * step);

const histX = d3.scaleLinear()
    .domain(histDomain)
    .range([margin.left, width - margin.right]);

const limits = [ticks[0], ticks[ticks.length - 1]];


const connectorLines = limits.map(rating => {

    const outer = x(rating);
    const inner = histX(rating);

    return [
        [outer, 0],
        [outer, connectorHeight / 2],
        [inner, connectorHeight / 2],
        [inner, connectorHeight + 15]
    ];
});


connector.selectAll("polyline")
    .data(connectorLines)
    .join("polyline")
    .attr("fill", "none")
    .attr("stroke", "var(--muted)")
    .attr("stroke-opacity", 0.4)
    .attr("stroke-width", 0.8)
    .transition(animation)
    .attr("points", d =>
        d.map(([px, py]) => `${px},${py}`).join(" ")
    );


const xAxis = d3.axisTop(x)
    .tickValues(ticks)
    .tickFormat(d =>
        d === meanGenre ? "0" : d3.format("+.1f")(d - meanGenre)
    );

axisLayer
    .attr("transform", `translate(0, ${margin.top})`)
    .transition(animation)
    .call(xAxis);
    


guides.selectAll("line.grid-line")
    .data(ticks)
    .join("line")
    .attr("class", "grid-line")
    .attr("y1", margin.top)
    .attr("y2", height - margin.bottom)
    .attr("stroke", "var(--line)")
    .transition(animation)
    .attr("x1", d => x(d))
    .attr("x2", d => x(d));







guides.selectAll("line.mean-line")
    .data([meanGenre])
    .join("line")
    .attr("class", "mean-line")
    .attr("y1", margin.top)
    .attr("y2", meanLineBottom)
    .attr("stroke", `var(--genre-${selectedGenre.toLowerCase()})`)
    .attr("stroke-width", 1.5)
    .attr("stroke-dasharray", "6 4")
    .transition(animation)
    .attr("x1", x(meanGenre))
    .attr("x2", x(meanGenre));


    guides.selectAll("text.mean-label")
        .data([meanGenre])
        .join("text")
        .attr("class", "mean-label")
        .attr("y", meanLineBottom + 15)
        .attr("text-anchor", "middle")
        .attr("font-size", 14)
        .attr("fill", "var(--ink)")
        .text(d => d.toFixed(2))
        .transition(animation)
        .attr("x", d => x(d));


}





const histDomain = [0.25, 5.25];
const ratingSpan = 1;


const maxRadius = (height - margin.top - margin.bottom) / 2;

const radius = d3.scaleSqrt()
    .domain([0, diary.length])
    .range([0, maxRadius]);


const centerY = (margin.top + height - margin.bottom) / 2;



updateGenre("Drama");





return { topGenres, updateGenre };

}