// Import pakage
const express = require('express');
const fs = require('fs');
const path = require('path');

const dataFile = process.env.CARS_DATA_FILE || path.join(__dirname, 'data', 'cars.json');
let cars = JSON.parse(fs.readFileSync(dataFile, 'utf-8'));
let app = express();


app.use(express.json());                // add request body to callback
app.use(express.static(path.join(__dirname, 'public')));    // using static folder

app.post('/login', (req, res)=>{
    console.log(req.body)
    res.status(200).json({
        status: "sucess"
    });
})

app.get('/cars', (req, res)=>{
    res.status(200).json({
        status: "sucess",
        data: {cars: cars}
    });
});


app.get('/cars/:id', (req, res)=>{
    
    var id = req.params.id*1;
    var car = cars.find(el => el.id === id); 
    if (!car) {
        return res.status(404).json({ status: "fail", message: "Car not found" });
    }

    res.status(200).json({
        status: "sucess",
        data: { car: car}
    });
    // res.status(200).send("bye");
    // console.log(car);
});
// 

app.post('/cars', (req, res)=>{
    let car = req.body || {};
    let plate = car.plate;
    if (typeof plate !== 'string' || plate.trim().length < 4) {
        return res.status(400).json({ status: "fail", message: "A valid plate is required" });
    }
    plate = plate.trim();
    // start from 1 when the lot is empty instead of crashing on cars[-1]
    let newId = cars.length ? Math.max(...cars.map(el => el.id*1)) + 1 : 1;
 
    function update(input) {
        var firstPart = input.substring(0,3);
        var secondPart = input.substring(3);
        return firstPart + " - " + secondPart;
    };

    plate = update(plate);
    car.plate = plate;

    car = Object.assign({id: newId}, car);

    cars.push(car);
    
    // fs.writeFileSync('./data/cars.json', JSON.stringify(cars), 'utf-8');
    fs.writeFile(dataFile, JSON.stringify(cars), ()=>{
        console.log('save succesfully..');
        res.status(200).send("created..");
    });
});

app.delete('/cars/:id', (req, res)=>{
    // console.log(req.params.id);
    let id = req.params.id*1;
    let index = cars.findIndex(el => el.id === id);
    // without this check, splice(-1, 1) removed the last car for an unknown id
    if (index === -1) {
        return res.status(404).json({ status: "fail", message: "Car not found" });
    }

    cars.splice(index, 1);
    /* 
    // for arrange the id in order
    cars.forEach(element => {
        element.id = cars.indexOf(element)+1;
    });
     */
    // console.log(cars);

    fs.writeFile(dataFile, JSON.stringify(cars), ()=>{
        res.status(200).send("Departed successfully.......");
    });
});

let port = process.env.PORT || 3000;
if (require.main === module) {
    app.listen(port, ()=>{
        console.log("Server started...");
    });
}

module.exports = app;
