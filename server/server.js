import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import Groq from "groq-sdk";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

const apiKey = process.env.GROQ_API_KEY;

console.log("GROQ API KEY loaded:", apiKey ? "YES" : "NO");

const groq = apiKey
  ? new Groq({
      apiKey: apiKey,
    })
  : null;


// ===============================
// TEST BACKEND
// ===============================

app.get("/", (req, res) => {
  res.json({
    message: "Chef Grok backend is running",
  });
});


// ===============================
// TEST GROQ API
// ===============================

app.get("/api/test", async (req, res) => {
  try {
    if (!groq) {
      return res.status(500).json({
        success: false,
        error: "GROQ_API_KEY is missing",
      });
    }

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",

      messages: [
        {
          role: "user",
          content: "Say Hello Chef Grok",
        },
      ],

      max_completion_tokens: 100,
    });

    const message =
      completion.choices?.[0]?.message?.content;

    res.json({
      success: true,
      message: message,
    });

  } catch (error) {
    console.error("Groq test error:", error);

    res.status(500).json({
      success: false,
      error:
        error?.error?.message ||
        error?.message ||
        "Groq API failed",
    });
  }
});


// ===============================
// RECIPE GENERATION
// ===============================

app.post("/api/recipe", async (req, res) => {
  console.log("\n==============================");
  console.log("RECIPE REQUEST RECEIVED");
  console.log("==============================");

  try {
    const { ingredients } = req.body;

    console.log("Ingredients:", ingredients);

    if (!Array.isArray(ingredients)) {
      return res.status(400).json({
        error: "Ingredients must be an array",
      });
    }

    if (ingredients.length === 0) {
      return res.status(400).json({
        error: "Please provide at least one ingredient",
      });
    }

    if (!groq) {
      return res.status(500).json({
        error: "GROQ_API_KEY is missing",
      });
    }

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",

      messages: [
        {
          role: "system",
          content: `
You are Chef Grok, a professional chef.

Create a delicious and practical recipe using the ingredients provided by the user.

Return the recipe in this exact structure:

RECIPE TITLE

Short description of the recipe.

INGREDIENTS

- ingredient
- ingredient
- ingredient

INSTRUCTIONS

1. First step.
2. Second step.
3. Third step.

Rules:
- Use clear headings.
- Keep instructions simple.
- Number every instruction.
- Do not use emojis.
- Plain text only.
          `,
        },

        {
          role: "user",
          content: `
Create a recipe using these ingredients:

${ingredients.join(", ")}
          `,
        },
      ],

      temperature: 0.7,
      max_completion_tokens: 600,
    });

    console.log("Groq response received");

    const recipe =
      completion.choices?.[0]?.message?.content?.trim();

    console.log("Recipe:", recipe);

    if (!recipe) {
      return res.status(500).json({
        error: "Groq returned an empty recipe",
      });
    }

    return res.status(200).json({
      recipe: recipe,
    });

  } catch (error) {
    console.error("\n==============================");
    console.error("GROQ API ERROR");
    console.error("==============================");
    console.error(error);

    return res.status(500).json({
      error:
        error?.error?.message ||
        error?.message ||
        "Failed to generate recipe",
    });
  }
});


// ===============================
// START SERVER
// ===============================

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});