@echo off
echo Digital Twin Platform - Sensor Data Generator
echo ===============================================
echo Generating realistic sensor data...
echo.

set /a cycle=0

:loop
set /a cycle=%cycle%+1
echo Cycle %cycle% - %time%

REM Generate random values for UNIT_001
set /a temp1=85+%random%%%10-5
set /a pres1=45+%random%%%6-3
set /a flow1=120+%random%%%20-10

REM Generate random values for UNIT_002  
set /a temp2=88+%random%%%8-4
set /a pres2=48+%random%%%8-4
set /a flow2=115+%random%%%15-7

REM Generate random values for UNIT_003
set /a temp3=82+%random%%%12-6
set /a pres3=52+%random%%%10-5
set /a flow3=125+%random%%%25-12

REM Generate random values for UNIT_004
set /a temp4=90+%random%%%15-7
set /a pres4=46+%random%%%7-3
set /a flow4=110+%random%%%18-9

REM Get current timestamp (simplified)
for /f "tokens=1-3 delims=/" %%a in ('date /t') do set date=%%c-%%a-%%b
for /f "tokens=1-2 delims= " %%a in ('time /t') do set time=%%a

REM Send data for UNIT_001
curl -s -X POST "http://localhost:8015/publish/sensor-data" -H "Content-Type: application/json" -d "{\"asset_id\":\"UNIT_001\",\"sensor_type\":\"temperature\",\"value\":%temp1%,\"unit\":\"°C\",\"timestamp\":\"2025-07-30T21:15:00\",\"quality\":\"good\"}" > nul
curl -s -X POST "http://localhost:8015/publish/sensor-data" -H "Content-Type: application/json" -d "{\"asset_id\":\"UNIT_001\",\"sensor_type\":\"pressure\",\"value\":%pres1%,\"unit\":\"bar\",\"timestamp\":\"2025-07-30T21:15:00\",\"quality\":\"good\"}" > nul
curl -s -X POST "http://localhost:8015/publish/sensor-data" -H "Content-Type: application/json" -d "{\"asset_id\":\"UNIT_001\",\"sensor_type\":\"flow_rate\",\"value\":%flow1%,\"unit\":\"L/min\",\"timestamp\":\"2025-07-30T21:15:00\",\"quality\":\"good\"}" > nul

REM Send data for UNIT_002
curl -s -X POST "http://localhost:8015/publish/sensor-data" -H "Content-Type: application/json" -d "{\"asset_id\":\"UNIT_002\",\"sensor_type\":\"temperature\",\"value\":%temp2%,\"unit\":\"°C\",\"timestamp\":\"2025-07-30T21:15:00\",\"quality\":\"good\"}" > nul
curl -s -X POST "http://localhost:8015/publish/sensor-data" -H "Content-Type: application/json" -d "{\"asset_id\":\"UNIT_002\",\"sensor_type\":\"pressure\",\"value\":%pres2%,\"unit\":\"bar\",\"timestamp\":\"2025-07-30T21:15:00\",\"quality\":\"good\"}" > nul
curl -s -X POST "http://localhost:8015/publish/sensor-data" -H "Content-Type: application/json" -d "{\"asset_id\":\"UNIT_002\",\"sensor_type\":\"flow_rate\",\"value\":%flow2%,\"unit\":\"L/min\",\"timestamp\":\"2025-07-30T21:15:00\",\"quality\":\"good\"}" > nul

REM Send data for UNIT_003
curl -s -X POST "http://localhost:8015/publish/sensor-data" -H "Content-Type: application/json" -d "{\"asset_id\":\"UNIT_003\",\"sensor_type\":\"temperature\",\"value\":%temp3%,\"unit\":\"°C\",\"timestamp\":\"2025-07-30T21:15:00\",\"quality\":\"good\"}" > nul
curl -s -X POST "http://localhost:8015/publish/sensor-data" -H "Content-Type: application/json" -d "{\"asset_id\":\"UNIT_003\",\"sensor_type\":\"pressure\",\"value\":%pres3%,\"unit\":\"bar\",\"timestamp\":\"2025-07-30T21:15:00\",\"quality\":\"good\"}" > nul
curl -s -X POST "http://localhost:8015/publish/sensor-data" -H "Content-Type: application/json" -d "{\"asset_id\":\"UNIT_003\",\"sensor_type\":\"flow_rate\",\"value\":%flow3%,\"unit\":\"L/min\",\"timestamp\":\"2025-07-30T21:15:00\",\"quality\":\"good\"}" > nul

REM Send data for UNIT_004
curl -s -X POST "http://localhost:8015/publish/sensor-data" -H "Content-Type: application/json" -d "{\"asset_id\":\"UNIT_004\",\"sensor_type\":\"temperature\",\"value\":%temp4%,\"unit\":\"°C\",\"timestamp\":\"2025-07-30T21:15:00\",\"quality\":\"good\"}" > nul
curl -s -X POST "http://localhost:8015/publish/sensor-data" -H "Content-Type: application/json" -d "{\"asset_id\":\"UNIT_004\",\"sensor_type\":\"pressure\",\"value\":%pres4%,\"unit\":\"bar\",\"timestamp\":\"2025-07-30T21:15:00\",\"quality\":\"good\"}" > nul
curl -s -X POST "http://localhost:8015/publish/sensor-data" -H "Content-Type: application/json" -d "{\"asset_id\":\"UNIT_004\",\"sensor_type\":\"flow_rate\",\"value\":%flow4%,\"unit\":\"L/min\",\"timestamp\":\"2025-07-30T21:15:00\",\"quality\":\"good\"}" > nul

echo Sent sensor data: U1[T:%temp1%,P:%pres1%,F:%flow1%] U2[T:%temp2%,P:%pres2%,F:%flow2%] U3[T:%temp3%,P:%pres3%,F:%flow3%] U4[T:%temp4%,P:%pres4%,F:%flow4%]

timeout /t 3 > nul
goto loop