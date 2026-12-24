export function createTooltip() {

    const element = d3.select("body")
        .append("div")
        .attr("class", "tooltip");

    return {
        show(text) {
            element
                .text(text)
                .style("opacity", 1);
        },

        move(event) {
            element
                .style("left", `${event.clientX + 15}px`)
                .style("top", `${event.clientY + 15}px`);
        },

        hide() {
            element.style("opacity", 0);
        }
    };
}