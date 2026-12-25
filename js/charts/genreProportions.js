import { getGenreData } from "../data.js";

export function drawGenreProportions(diary, topGenres) {

    const width = 350;
    const height = 450;

    const svg = d3.select("#genre-proportions")
        .append("svg")
        .attr("width", width)
        .attr("height", height);

    const maxRadius = 32;
    const centerX = 50;

    const y = d3.scalePoint()
        .domain(topGenres)
        .range([45, height - 45]);


    console.log(y("Drama"));
    console.log(y("Comedy"));

    const radius = d3.scaleSqrt()
        .domain([0, 1])
        .range([0, maxRadius]);

    const outerLayer = svg.append("g");
    const innerLayer = svg.append("g");

    function updateProportions(genre) {



        const { selectedViewings, overlaps } = getGenreData(
            diary, topGenres, genre
        );

        const selectedColor = getComputedStyle(document.documentElement)
            .getPropertyValue(`--genre-${genre.toLowerCase()}`)
            .trim();

        const proportions = topGenres.map(g => {

            const count = g === genre
                ? selectedViewings.length
                : overlaps.find(d => d.genre === g).viewings.length;

            return {
                genre: g,
                count: count,
                fraction: count / selectedViewings.length
            };
        });

        const animation = svg.transition()
            .duration(500);

        outerLayer.selectAll("circle")
            .data(proportions, d => d.genre)
            .join(enter => enter.append("circle")
                .attr("fill", selectedColor)
            )
            .attr("cx", centerX)
            .attr("cy", d => y(d.genre))
            .attr("r", maxRadius)
            .attr("fill-opacity", 0.35)
            .transition(animation)
            .attr("fill", selectedColor);

        innerLayer.selectAll("circle")
            .data(proportions, d => d.genre)
            .join(enter => enter.append("circle")
                .attr("r", 0)
            )
            .attr("cx", centerX)
            .attr("cy", d => y(d.genre))
            .attr("fill", d => `var(--genre-${d.genre.toLowerCase()})`)
            .attr("stroke", "var(--paper)")
            .attr("stroke-width", 0.5)
            .transition(animation)
            .attr("r", d => radius(d.fraction))
            .attr("opacity", d => d.genre === genre ? 0 : 1);




        console.table(proportions);
    }

    updateProportions(topGenres[0]);

    return { updateProportions };
}