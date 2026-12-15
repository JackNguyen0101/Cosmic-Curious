const year = document.getElementById("year");
const questionForm = document.getElementById("qform");
const questionInput = document.getElementById("qinput");
const answer = document.getElementById("answer");

if (year) {
  year.textContent = new Date().getFullYear();
}

questionForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  const question = questionInput.value.trim();
  if (!question) return;

  const normalizedQuestion = question.toLowerCase();
  const earthQuestion =
    /earth|planet/.test(normalizedQuestion) &&
    /spin|rotation|stop/.test(normalizedQuestion);

  let destination = "#physics";
  let destinationLabel = "Browse physics";
  let topic = "physics";

  if (earthQuestion) {
    destination = "articles/earth_stop_spinning.html";
    destinationLabel = "Read the Earth article";
    topic = "what-if";
  } else if (
    /moon|planet|galaxy|universe|star|space/.test(normalizedQuestion)
  ) {
    destination = "#space";
    destinationLabel = "Browse space";
    topic = "space";
  } else if (/what if|imagine|could|would/.test(normalizedQuestion)) {
    destination = "#whatif";
    destinationLabel = "Browse what-if questions";
    topic = "what-if";
  }

  answer.replaceChildren();
  answer.append(`Your question is a great ${topic} topic. `);

  const link = document.createElement("a");
  link.href = destination;
  link.textContent = destinationLabel;
  answer.append(link);
});
