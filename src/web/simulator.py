from fastapi import APIRouter
from pydantic import BaseModel, Field

from src.machine.alphabets import InputSymbol
from src.machine.mealy_machine import MealyMachine
from src.machine.states import State
from src.machine.outputs import get_output
from src.machine.transitions import get_next_state

router = APIRouter(prefix="/api/simulator")


class SimulationBatch(BaseModel):
    state: State
    inputs: list[InputSymbol] = Field(min_length=1, max_length=100)


@router.get("/model")
def model():
    return {
        "delta": {s: [get_next_state(s, i) for i in InputSymbol] for s in State},
        "lambda": {s: [get_output(s, i) for i in InputSymbol] for s in State},
    }


@router.post("/process")
def process(batch: SimulationBatch):
    machine = MealyMachine(batch.state)
    rows = []
    for symbol in batch.inputs:
        result = machine.process(symbol)
        rows.append(dict(previous=result.current_state, input=symbol,
                         output=result.output, next=result.next_state))
    return rows

