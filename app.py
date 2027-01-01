import os

from flask import Flask, render_template

app = Flask(__name__)


@app.get("/")
def home():
    return "Use o link individual da sua retrospectiva."


@app.get("/retrospectiva")
def retrospectiva():
    return "Use o link individual da sua retrospectiva."


@app.get("/retrospectiva/4a67")
def joao_guilherme():
    return render_template("joao-guilherme/index.html")


@app.get("/retrospectiva/6c756973")
def luiz():
    return render_template("luiz/index.html")


@app.get("/retrospectiva/706564726f")
def pedro():
    return render_template("pedro/index.html")


@app.get("/retrospectiva/73616d")
def samanda():
    return render_template("samanda/index.html")


@app.get("/retrospectiva/6d6174657573")
def mateus():
    return render_template("mateus/index.html")


@app.get("/retrospectiva/73616d75656c")
def samuel():
    return render_template("samuel/index.html")


@app.get("/retrospectiva/66656c6173")
def felipe():
    return render_template("felipe/index.html")


@app.get("/retrospectiva/6d6172636f73")
def marcos():
    return render_template("marcos/index.html")


@app.get("/retrospectiva/6a70")
def joao_pedro():
    return render_template("joao-pedro/index.html")


@app.get("/retrospectiva/6672616e")
def francis():
    return render_template("francis/index.html")


@app.get("/retrospectiva/7065647261")
def flavio():
    return render_template("flavio/index.html")


@app.get("/retrospectiva/6d616e6479")
def amanda():
    return render_template("amanda/index.html")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "5000")), debug=False)
