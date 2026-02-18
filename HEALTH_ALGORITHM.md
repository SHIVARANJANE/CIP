# Algorithm: Multi-Parametric Appliance Health Assessment

## 1. Input Data
Let $D$ be the set of time-series readings for a specific appliance over a 24-hour period.
Each reading $r_t \in D$ consists of:
*   $V_t$: Input Voltage (Volts)
*   $I_t$: Input Current (Amps)
*   $P_t$: Active Power (Watts)
*   $T$: Sampling interval (minutes)

Let $P_{rated}$ be the rated power of the appliance.
Let $V_{nom} = 230V$ be the nominal grid voltage.
Let $V_{tol} = 23V$ be the allowable voltage tolerance (10%).

## 2. Derived Electrical Metrics
For each timestamp $t$, calculate:
1.  **Apparent Power ($S_t$)**:
    $$S_t = V_t \times I_t$$
2.  **Power Factor ($PF_t$)**:
    $$PF_t = \frac{P_t}{S_t}$$
    *(If $S_t = 0$, $PF_t = 1$)*
3.  **Reactive Power ($Q_t$)**:
    $$Q_t = \sqrt{S_t^2 - P_t^2}$$

## 3. Feature Extraction
Compute statistical moments for the derived series $Q$, $P$, $PF$, and $V$:
*   $\mu_X$: Mean of series $X$
*   $\sigma_X$: Standard Deviation of series $X$
*   $max_X, min_X$: Maximum and Minimum values
*   $skew_X$: Skewness (measure of asymmetry)
*   $kurt_X$: Kurtosis (measure of "tailedness")

## 4. Normalization Function
Define a normalization function $\eta(x, x_{ref})$ to map values to a $[0, 1]$ stress scale:
$$
\eta(x, x_{ref}) = \min\left(\frac{|x|}{x_{ref}}, 1.0\right)
$$

## 5. Stress Index Calculation

### A. Current Stress Index (CSI)
Captures thermal stress, winding degradation, and erratic load behavior.
$$
\begin{aligned}
CSI = \;& 0.25 \cdot \eta(skew_Q, 3.0) \\
    & + 0.20 \cdot \eta(max_Q, P_{rated}) \\
    & + 0.15 \cdot \eta(\mu_Q, P_{rated}) \\
    & + 0.15 \cdot \eta(\sigma_Q, \frac{P_{rated}}{2}) \\
    & + 0.15 \cdot \eta(skew_P, 3.0) \\
    & + 0.10 \cdot \eta(kurt_P, 10.0)
\end{aligned}
$$

### B. Power Stress Index (PSI)
Captures mechanical stress and operational instability. Ideally, $PF \approx 1$.
$$
\begin{aligned}
PSI = \;& 0.35 \cdot (1.0 - \mu_{PF}) \\
    & + 0.25 \cdot (1.0 - max_{PF}) \\
    & + 0.20 \cdot (1.0 - min_{PF}) \\
    & + 0.20 \cdot \sigma_{PF}
\end{aligned}
$$

### C. Voltage Deviation Index (VDI)
Captures external grid stress affecting the appliance.
$$
\begin{aligned}
VDI = \;& 0.50 \cdot \eta(|max_V - V_{nom}|, V_{tol}) \\
    & + 0.50 \cdot \eta(|min_V - V_{nom}|, V_{tol})
\end{aligned}
$$

## 6. Daily Health Score Aggregation
Calculate the weighted Total Stress ($S_{total}$) and final Health Score ($H_{daily}$):

$$S_{total} = 0.55 \cdot CSI + 0.30 \cdot PSI + 0.15 \cdot VDI$$

$$H_{daily} = 100 \times (1 - S_{total})$$

*Result is clamped to range $[0, 100]$.*

## 7. Status Classification
Classify the appliance state based on $H_{daily}$:

$$
Status = \begin{cases} 
\text{Healthy}, & \text{if } H_{daily} \ge 75 \\
\text{Warning}, & \text{if } 50 \le H_{daily} < 75 \\
\text{Critical}, & \text{if } H_{daily} < 50 
\end{cases}
$$
